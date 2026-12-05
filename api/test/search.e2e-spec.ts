import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

// Needs a running, migrated database. It removes what it creates.
describe('Product search (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let countyId: number;
  let homeId: number;
  let categoryId: number;

  const run = Date.now();
  const home = { latitude: -0.3, longitude: 36.07 };
  const names: Record<string, string> = {
    near: `Near sukuma ${run}`,
    far: `Far sukuma ${run}`,
  };

  const ids: Record<string, number> = {};

  // A shop this many km north of the shopper, selling one product.
  const shop = async (
    key: string,
    km: number,
    price: string,
    {
      status = 'APPROVED' as 'APPROVED' | 'PENDING',
      isVisible = true,
      isActive = true,
    } = {},
  ) => {
    const user = await prisma.user.create({
      data: {
        name: key,
        email: `search-${key}-${run}@example.test`,
        password: 'not-used',
        locationId: homeId,
        isActive,
      },
    });
    const vendor = await prisma.vendor.create({
      data: {
        userId: user.id,
        businessName: `Shop ${key} ${run}`,
        phone: '0712345678',
        locationId: homeId,
        latitude: home.latitude + km / 111.19,
        longitude: home.longitude,
        status,
      },
    });
    const product = await prisma.product.create({
      data: {
        vendorId: vendor.id,
        categoryId,
        name: names[key] ?? `${key} ${run}`,
        price,
        unit: 'bundle',
        stock: 5,
        isVisible,
      },
    });
    ids[key] = product.id;
  };

  const search = (query: Record<string, string | number> = {}) =>
    request(app.getHttpServer())
      .get('/products')
      .query({ categoryId, locationId: homeId, ...query });

  const found = (body: { items: { name: string }[] }) =>
    body.items.map((item) => item.name);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    const county = await prisma.location.create({
      data: { name: `Search county ${run}`, level: 'COUNTY' },
    });
    countyId = county.id;
    const place = await prisma.location.create({
      data: {
        name: `Search home ${run}`,
        level: 'NEIGHBOURHOOD',
        parentId: countyId,
        ...home,
      },
    });
    homeId = place.id;
    const category = await prisma.category.create({
      data: { name: `Search greens ${run}` },
    });
    categoryId = category.id;

    // The far one is created last, so "newest first" alone would be wrong.
    await shop('near', 2, '50');
    // None of these three may ever appear.
    await shop('waiting', 1, '10', { status: 'PENDING' });
    await shop('hidden', 1, '10', { isVisible: false });
    await shop('suspended', 1, '10', { isActive: false });
    await shop('far', 4, '30');
  });

  afterAll(async () => {
    await prisma.product.deleteMany({ where: { categoryId } });
    await prisma.vendor.deleteMany({ where: { locationId: homeId } });
    await prisma.user.deleteMany({ where: { locationId: homeId } });
    await prisma.category.delete({ where: { id: categoryId } });
    await prisma.location.delete({ where: { id: homeId } });
    await prisma.location.delete({ where: { id: countyId } });
    await app.close();
  });

  it('shows the 2 km shop as nearby, without a login', async () => {
    const res = await search().expect(200);
    expect(found(res.body)).toEqual([names.near]);
    expect(res.body.total).toBe(1);
    expect(res.body.items[0]).toMatchObject({
      price: '50',
      unit: 'bundle',
      stock: 5,
      distanceKm: 2,
      nearby: true,
      vendor: { location: { id: homeId } },
    });
    expect(res.body.items[0].vendor).not.toHaveProperty('latitude');
  });

  it('adds the 4 km shop when widened, closest first', async () => {
    const res = await search({ scope: 'all' }).expect(200);
    expect(found(res.body)).toEqual([names.near, names.far]);
    expect(res.body.items[1].nearby).toBe(false);
    const second = await search({ scope: 'all', limit: 1, page: 2 });
    expect(found(second.body)).toEqual([names.far]);
    expect(second.body.total).toBe(2);
  });

  it('never shows a pending shop, hidden product or suspended owner', async () => {
    const res = await search({ scope: 'all' }).expect(200);
    expect(found(res.body)).toEqual([names.near, names.far]);
  });

  it('ignores empty filter boxes', async () => {
    const res = await search({
      scope: 'all',
      minPrice: 40,
      maxPrice: '',
      search: '',
    }).expect(200);
    expect(found(res.body)).toEqual([names.near]);
    await search({ categoryId: '', locationId: '' }).expect(200);
  });

  it('filters by words and price', async () => {
    const words = await search({ scope: 'all', search: 'FAR SUKUMA' });
    expect(found(words.body)).toEqual([names.far]);
    const cheap = await search({ scope: 'all', maxPrice: 40 });
    expect(found(cheap.body)).toEqual([names.far]);
  });

  it('shows everything when the place has no map point', async () => {
    const res = await search({ locationId: countyId }).expect(200);
    expect(res.body.total).toBe(2);
    expect(res.body.items[0].distanceKm).toBeNull();
  });

  it('refuses a bad price range and an unknown place', async () => {
    await search({ minPrice: 100, maxPrice: 1 }).expect(400);
    await search({ locationId: 999999999 }).expect(404);
    await search({ locationId: '99999999999' }).expect(400);
    await search({ categoryId: '99999999999' }).expect(400);
  });

  const open = (id: number | string, query: Record<string, number> = {}) =>
    request(app.getHttpServer()).get(`/products/${id}`).query(query);

  it('opens one product without a login, with its distance', async () => {
    const res = await open(ids.near, { locationId: homeId }).expect(200);
    expect(res.body).toMatchObject({
      id: ids.near,
      name: names.near,
      price: '50',
      distanceKm: 2,
      nearby: true,
      vendor: { location: { id: homeId } },
    });
    expect(res.body.vendor).not.toHaveProperty('latitude');
  });

  it('leaves distance empty when no place is sent', async () => {
    const res = await open(ids.far).expect(200);
    expect(res.body).toMatchObject({ distanceKm: null, nearby: null });
  });

  it.each(['waiting', 'hidden', 'suspended'])(
    'answers 404 for the %s product',
    async (key) => {
      await open(ids[key]).expect(404);
    },
  );

  // A decision, not an accident: it can be restocked, and links keep working.
  it('keeps a sold-out product visible', async () => {
    const where = { id: ids.near };
    await prisma.product.update({ where, data: { stock: 0 } });
    const one = await open(ids.near).expect(200);
    expect(one.body.stock).toBe(0);
    const list = await search().expect(200);
    expect(found(list.body)).toContain(names.near);
    await prisma.product.update({ where, data: { stock: 5 } });
  });

  it('answers 404 for no such id and 400 for a bad one', async () => {
    await open(2_147_483_647).expect(404);
    for (const bad of ['abc', '0', '1.5', '99999999999']) {
      await open(bad).expect(400);
    }
  });
});
