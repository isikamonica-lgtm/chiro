const assert = require('node:assert/strict');
const test = require('node:test');
require('reflect-metadata');
const { ServiceCategoriesService } = require('../dist/categories/service-categories.service.js');

void test('public service categories contain only active top-level groups and children', async () => {
  let query;
  const service = new ServiceCategoriesService({
    serviceCategory: { findMany: async (options) => { query = options; return []; } },
  });
  await service.publicList();
  assert.deepEqual(query.where, { parentId: null, isActive: true });
  assert.deepEqual(query.include.children.where, { isActive: true });
});

void test('service subcategories cannot have a subcategory as parent', async () => {
  const service = new ServiceCategoriesService({
    serviceCategory: { findUnique: async () => ({ id: 2, parentId: 1, slug: 'laundry-wash-fold' }) },
  });
  await assert.rejects(service.create({ name: 'Delicates', parentId: 2 }), { status: 400 });
});

void test('new subcategory receives a stable parent-prefixed slug', async () => {
  let created;
  const service = new ServiceCategoriesService({
    serviceCategory: {
      findUnique: async () => ({ id: 1, parentId: null, slug: 'laundry' }),
      findFirst: async () => null,
      create: async ({ data }) => { created = data; return { id: 2, ...data }; },
    },
  });
  await service.create({ name: 'Wash & fold', parentId: 1 });
  assert.equal(created.slug, 'laundry-wash-fold');
  assert.equal(created.isActive, true);
});

void test('renaming a service category retains its slug', async () => {
  let changes;
  const service = new ServiceCategoriesService({
    serviceCategory: {
      findUnique: async () => ({ id: 1, parentId: null, slug: 'laundry' }),
      findFirst: async () => null,
      update: async ({ data }) => { changes = data; return { id: 1, ...data }; },
    },
  });
  await service.update(1, { name: 'Laundry care', isActive: false });
  assert.equal(changes.slug, undefined);
  assert.equal(changes.isActive, false);
});

void test('a service group with subcategories cannot be deleted', async () => {
  let deleted = false;
  const service = new ServiceCategoriesService({
    serviceCategory: {
      findUnique: async () => ({ id: 1, _count: { children: 2 } }),
      delete: async () => { deleted = true; },
    },
  });
  await assert.rejects(service.remove(1), { status: 409 });
  assert.equal(deleted, false);
});
