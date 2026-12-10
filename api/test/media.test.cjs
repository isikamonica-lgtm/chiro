const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { Writable } = require('node:stream');
const { v2: cloudinary } = require('cloudinary');
const { MediaService } = require('../dist/media/media.service');

const originalUpload = cloudinary.uploader.upload_stream;
const originalDestroy = cloudinary.uploader.destroy;
const environment = Object.fromEntries(['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET', 'JWT_SECRET'].map((key) => [key, process.env[key]]));
let uploaded, removed, records;

function mockCloudinary(overrides = {}) {
  cloudinary.uploader.upload_stream = (options, callback) => {
    uploaded.push(options);
    return new Writable({
      write(_chunk, _encoding, done) { done(); },
      final(done) {
        done();
        callback(null, { public_id: options.public_id, secure_url: `https://res.cloudinary.com/test/image/upload/v1/${options.public_id}.jpg`,
          resource_type: options.resource_type, format: 'jpg', bytes: 100, width: 100, height: 100, ...overrides });
      },
    });
  };
  cloudinary.uploader.destroy = async (id, options) => { removed.push({ id, options }); return { result: 'ok' }; };
}
function database() {
  return { mediaAsset: {
    create: async ({ data }) => { const asset = { id: 'asset-1', ...data }; records.push(asset); return asset; },
    findFirst: async ({ where }) => records.find((asset) => Object.entries(where).every(([key, value]) => asset[key] === value)) ?? null,
  } };
}
const owner = { id: 3, role: 'CONSUMER' };
const file = (mimetype = 'image/jpeg', length = 100) => ({ mimetype, buffer: Buffer.alloc(length) });
const status = (code) => (error) => error.getStatus?.() === code;

beforeEach(() => {
  Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: 'test', CLOUDINARY_API_KEY: 'test-key', CLOUDINARY_API_SECRET: 'test-secret', JWT_SECRET: 'test-jwt-secret' });
  uploaded = []; removed = []; records = [];
  mockCloudinary();
});
afterEach(() => {
  cloudinary.uploader.upload_stream = originalUpload;
  cloudinary.uploader.destroy = originalDestroy;
  for (const [key, value] of Object.entries(environment)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});

void test('saves owned media metadata and returns no credentials', async () => {
  const service = new MediaService(database());
  const asset = await service.upload(owner, 'profile', file());
  assert.match(asset.publicId, /^chiro\/users\/3\/profile\//);
  assert.equal(records[0].ownerId, 3);
  assert.equal(uploaded[0].overwrite, false);
  assert.equal(JSON.stringify(asset).includes('test-secret'), false);
  await service.assertProfilePhoto(3, asset.url);
  await assert.rejects(service.assertProfilePhoto(4, asset.url), status(400));
});

void test('rejects permissions, missing files, types and image limits before calling Cloudinary', async () => {
  const service = new MediaService(database());
  await assert.rejects(service.upload(owner, 'product', file()), status(403));
  await assert.rejects(service.upload(owner, 'profile'), status(400));
  await assert.rejects(service.upload(owner, 'profile', file('image/svg+xml')), status(400));
  await assert.rejects(service.upload(owner, 'profile', file('video/mp4')), status(400));
  await assert.rejects(service.upload(owner, 'profile', file('image/jpeg', 5 * 1024 * 1024 + 1)), status(400));
  assert.equal(uploaded.length, 0);
});

void test('missing credentials return an actionable unavailable response', async () => {
  delete process.env.CLOUDINARY_API_SECRET;
  await assert.rejects(new MediaService(database()).upload(owner, 'profile', file()), status(503));
  assert.equal(uploaded.length, 0);
});

void test('cleans up Cloudinary after a database failure or excessive video duration', async () => {
  const db = database();
  db.mediaAsset.create = async () => { throw new Error('Database unavailable'); };
  await assert.rejects(new MediaService(db).upload(owner, 'profile', file()), /Database unavailable/);
  assert.equal(removed.length, 1);
  mockCloudinary({ resource_type: 'video', format: 'mp4', duration: 121 });
  await assert.rejects(new MediaService(database()).upload({ id: 3, role: 'VENDOR' }, 'product', file('video/mp4')), status(400));
  assert.equal(removed[1].options.resource_type, 'video');
  assert.equal(records.length, 0);
});

void test('provider errors return a generic error without leaking provider details', async () => {
  cloudinary.uploader.upload_stream = (_options, callback) => new Writable({
    write(_chunk, _encoding, done) { done(); },
    final(done) { done(); callback({ message: 'test-secret provider detail' }); },
  });
  await assert.rejects(new MediaService(database()).upload(owner, 'profile', file()), (error) => error.getStatus() === 502 && !error.message.includes('test-secret'));
});

void test('profile saves accept only owned uploads, unchanged legacy photos or removal', async () => {
  const { AuthService } = require('../dist/auth/auth.service');
  const db = database();
  let updates = 0;
  db.user = {
    findUniqueOrThrow: async () => ({ photoUrl: 'data:image/jpeg;base64,legacy' }),
    update: async () => { updates++; },
  };
  const media = new MediaService(db);
  const auth = new AuthService(db, {}, media);
  auth.me = async () => ({ id: 3 });
  const other = await media.upload({ id: 4, role: 'CONSUMER' }, 'profile', file());
  await assert.rejects(auth.updateProfile(3, { name: 'Steve', phone: '', photoUrl: other.url }), status(400));
  assert.equal(updates, 0);
  const owned = await media.upload(owner, 'profile', file());
  await auth.updateProfile(3, { name: 'Steve', phone: '', photoUrl: owned.url });
  await auth.updateProfile(3, { name: 'Steve', phone: '', photoUrl: 'data:image/jpeg;base64,legacy' });
  await auth.updateProfile(3, { name: 'Steve', phone: '', photoUrl: null });
  assert.equal(updates, 3);
});

void test('HTTP endpoint authenticates, validates multipart input and saves profile media', async () => {
  const { Test } = require('@nestjs/testing');
  const { JwtService } = require('@nestjs/jwt');
  const request = require('supertest');
  const { AppModule } = require('../dist/app.module');
  const { PrismaService } = require('../dist/prisma/prisma.service');
  const db = database();
  db.user = { findUnique: async () => ({ id: 3, role: 'CONSUMER', isActive: true }) };
  const module = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(PrismaService).useValue(db).compile();
  const app = module.createNestApplication();
  await app.init();
  try {
    const token = new JwtService().sign({ sub: 3 }, { secret: process.env.JWT_SECRET });
    const api = request(app.getHttpServer());
    await api.post('/media/upload').field('purpose', 'profile').attach('file', Buffer.from('image'), { filename: 'a.jpg', contentType: 'image/jpeg' }).expect(401);
    await api.post('/media/upload').auth(token, { type: 'bearer' }).field('purpose', 'invalid').attach('file', Buffer.from('image'), { filename: 'a.jpg', contentType: 'image/jpeg' }).expect(400);
    await api.post('/media/upload').auth(token, { type: 'bearer' }).field('purpose', 'product').attach('file', Buffer.from('image'), { filename: 'a.jpg', contentType: 'image/jpeg' }).expect(403);
    await api.post('/media/upload').auth(token, { type: 'bearer' }).field('purpose', 'profile').expect(400);
    const response = await api.post('/media/upload').auth(token, { type: 'bearer' }).field('purpose', 'profile').attach('file', Buffer.from('image'), { filename: 'a.jpg', contentType: 'image/jpeg' }).expect(201);
    assert.equal(response.body.resourceType, 'image');
    assert.equal(records[0].ownerId, 3);
  } finally { await app.close(); }
});

function galleryDatabase() {
  const db = database();
  db.product = {
    findFirst: async ({ where }) => where.id === 10 && where.vendor.userId === 3 ? { id: 10, vendor: { status: 'APPROVED' } } : null,
    update: async ({ data }) => { db.cover = data.imageUrl; return { id: 10, ...data }; },
  };
  db.rows = [];
  db.productMedia = {
    findMany: async () => db.rows.map((row) => ({ ...row, asset: records.find((asset) => asset.id === row.assetId) })),
    deleteMany: async () => { db.rows = []; },
    createMany: async ({ data }) => { db.rows = data; },
  };
  db.mediaAsset.findMany = async ({ where }) => records.filter((asset) => where.id.in.includes(asset.id) && asset.ownerId === where.ownerId && asset.purpose === where.purpose);
  db.$transaction = async (operations) => Promise.all(operations);
  db.vendor = { findUnique: async () => ({ id: 1 }), update: async ({ data }) => { db.storePhoto = data.imageUrl; return { id: 1, ...data }; } };
  return db;
}
void test('product galleries persist ordered owned product assets and set or remove the cover', async () => {
  const db = galleryDatabase();
  const service = new MediaService(db);
  records.push({ id: 'one', ownerId: 3, purpose: 'product', resourceType: 'image', url: 'https://example.test/one.jpg' }, { id: 'two', ownerId: 3, purpose: 'product', resourceType: 'video', url: 'https://example.test/two.mp4' });
  const vendor = { id: 3, role: 'VENDOR' };
  const saved = await service.saveGallery(vendor, 10, ['one', 'two']);
  assert.deepEqual(saved.map((asset) => asset.id), ['one', 'two']);
  assert.equal(db.cover, records[0].url);
  assert.deepEqual(db.rows.map((row) => row.position), [0, 1]);
  await service.saveGallery(vendor, 10, []);
  assert.equal(db.cover, null);
  assert.equal(db.rows.length, 0);
});
void test('gallery attachments reject wrong owners, purposes, cover videos, duplicates and excess slots', async () => {
  const service = new MediaService(galleryDatabase());
  const vendor = { id: 3, role: 'VENDOR' };
  records.push({ id: 'other', ownerId: 4, purpose: 'product', resourceType: 'image' }, { id: 'profile', ownerId: 3, purpose: 'profile', resourceType: 'image' }, { id: 'video', ownerId: 3, purpose: 'product', resourceType: 'video' });
  for (const ids of [['other'], ['profile'], ['video'], ['x', 'x'], Array.from({ length: 7 }, (_, index) => String(index))]) await assert.rejects(service.saveGallery(vendor, 10, ids), status(400));
  await assert.rejects(service.gallery({ id: 4, role: 'VENDOR' }, 10), status(404));
  await assert.rejects(service.saveGallery(owner, 10, []), status(403));
});
void test('store photos accept only owned store images and support removal', async () => {
  const db = galleryDatabase();
  const service = new MediaService(db);
  const vendor = { id: 3, role: 'VENDOR' };
  records.push({ id: 'store', ownerId: 3, purpose: 'store', resourceType: 'image', url: 'https://example.test/store.jpg' }, { id: 'product', ownerId: 3, purpose: 'product', resourceType: 'image' });
  await service.saveStorePhoto(vendor, 'store');
  assert.equal(db.storePhoto, records[0].url);
  await assert.rejects(service.saveStorePhoto(vendor, 'product'), status(400));
  await assert.rejects(service.saveStorePhoto(owner, 'store'), status(403));
  await service.saveStorePhoto(vendor, null);
  assert.equal(db.storePhoto, null);
});
void test('provider-detected unsupported formats are rejected and cleaned up', async () => {
  mockCloudinary({ format: 'svg' });
  await assert.rejects(new MediaService(database()).upload(owner, 'profile', file()), status(400));
  assert.equal(removed.length, 1);
  assert.equal(records.length, 0);
});

void test('provider credential rejections are actionable and do not expose configuration', async () => {
  cloudinary.uploader.upload_stream = (_options, callback) => new Writable({
    write(_chunk, _encoding, done) { done(); },
    final(done) { done(); callback({ http_code: 401, message: 'cloud_name mismatch test-secret' }); },
  });
  await assert.rejects(new MediaService(database()).upload(owner, 'profile', file()), (error) => error.getStatus() === 503 && error.message.includes('not configured correctly') && !error.message.includes('test-secret'));
  assert.equal(records.length, 0);
});
