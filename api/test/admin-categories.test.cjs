const assert = require('node:assert/strict');
const test = require('node:test');
require('reflect-metadata');
const { CategoriesService } = require('../dist/categories/categories.service.js');

void test('admin list includes linked product counts', async () => {
  let query;
  const categories = new CategoriesService({
    category: {
      findMany: async (options) => {
        query = options;
        return [{ id: 1, name: 'Groceries', _count: { products: 2 } }];
      },
    },
  });
  const result = await categories.adminList();
  assert.deepEqual(query.include._count.select, { products: true });
  assert.equal(result[0]._count.products, 2);
});

void test('a category with products cannot be deleted', async () => {
  let deleted = false;
  const categories = new CategoriesService({
    product: { count: async () => 2 },
    category: { delete: async () => { deleted = true; } },
  });
  await assert.rejects(categories.remove(1), { status: 409 });
  assert.equal(deleted, false);
});

void test('an empty category can be deleted', async () => {
  let deleted = false;
  const categories = new CategoriesService({
    product: { count: async () => 0 },
    category: { delete: async () => { deleted = true; } },
  });
  await categories.remove(1);
  assert.equal(deleted, true);
});
