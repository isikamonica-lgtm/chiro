const assert = require('node:assert/strict');
const test = require('node:test');
require('reflect-metadata');
const { LocationsService } = require('../dist/locations/locations.service.js');

function service(overrides = {}) {
  const prisma = {
    location: {
      findUnique: async () => null,
      findFirst: async () => null,
      create: async ({ data }) => ({ id: 10, ...data }),
      ...overrides.location,
    },
    ...overrides,
  };
  return new LocationsService(prisma);
}

void test('a town must belong to a county', async () => {
  const locations = service({ location: { findUnique: async () => ({ level: 'TOWN' }) } });
  await assert.rejects(
    locations.create({ name: 'New Town', level: 'TOWN', parentId: 2 }),
    { status: 400 },
  );
});

void test('nearby neighbourhoods need a map centre', async () => {
  const locations = service({ location: { findUnique: async () => ({ level: 'TOWN' }) } });
  await assert.rejects(
    locations.create({ name: 'New Area', level: 'NEIGHBOURHOOD', parentId: 2 }),
    { status: 400 },
  );
});

void test('unreferenced areas can be deleted', async () => {
  let deleted = false;
  const tx = {
    $queryRaw: async () => [{ id: 5 }],
    location: {
      count: async () => 0,
      delete: async () => { deleted = true; },
    },
    user: { count: async () => 0 },
    vendor: { count: async () => 0 },
  };
  const locations = service({ $transaction: (callback) => callback(tx) });
  await locations.remove(5);
  assert.equal(deleted, true);
});

void test('areas with linked users cannot be deleted', async () => {
  let deleted = false;
  const tx = {
    $queryRaw: async () => [{ id: 5 }],
    location: {
      count: async () => 0,
      delete: async () => { deleted = true; },
    },
    user: { count: async () => 1 },
    vendor: { count: async () => 0 },
  };
  const locations = service({ $transaction: (callback) => callback(tx) });
  await assert.rejects(locations.remove(5), { status: 409 });
  assert.equal(deleted, false);
});
