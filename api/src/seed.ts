// Development starter places and categories, plus an optional first admin.
// For a clean production database, use bootstrap:admin instead.
//   npm run seed
import 'dotenv/config';
import { LocationLevel } from './generated/prisma/enums';
import { PrismaService } from './prisma/prisma.service';
import { createInitialAdmin } from './seed-admin';

// [name, latitude, longitude]. The points are approximate neighbourhood centres.
type Spot = [string, number, number];

const PLACES: Record<string, Record<string, Spot[]>> = {
  Nakuru: {
    'Nakuru Town': [
      ['Milimani', -0.283, 36.07],
      ['Section 58', -0.292, 36.092],
      ['Lanet', -0.298, 36.14],
    ],
  },
  Kisumu: {
    'Kisumu City': [
      ['Milimani', -0.108, 34.752],
      ['Nyalenda', -0.113, 34.766],
      ['Mamboleo', -0.06, 34.776],
    ],
  },
  Nairobi: {
    Westlands: [
      ['Parklands', -1.263, 36.816],
      ['Kangemi', -1.27, 36.749],
    ],
  },
};

// The same names the web screens use.
const CATEGORIES = [
  'Groceries & Produce',
  'Water & Drinks',
  'Prepared Food & Bakery',
  'Household Essentials',
  'Electronics & Appliances',
  'Home & Hardware',
  'Clothing & Personal Care',
  'School & Office Supplies',
];

async function findOrCreate(
  prisma: PrismaService,
  name: string,
  level: LocationLevel,
  parentId: number | null,
  point?: { latitude: number; longitude: number },
) {
  const found = await prisma.location.findFirst({ where: { name, parentId } });
  return (
    found ??
    prisma.location.create({ data: { name, level, parentId, ...point } })
  );
}

async function main() {
  const prisma = new PrismaService();
  try {
    let firstCountyId: number | undefined;
    for (const [countyName, towns] of Object.entries(PLACES)) {
      const county = await findOrCreate(prisma, countyName, 'COUNTY', null);
      firstCountyId ??= county.id;
      for (const [townName, spots] of Object.entries(towns)) {
        const town = await findOrCreate(prisma, townName, 'TOWN', county.id);
        for (const [name, latitude, longitude] of spots) {
          await findOrCreate(prisma, name, 'NEIGHBOURHOOD', town.id, {
            latitude,
            longitude,
          });
        }
      }
    }
    await prisma.category.createMany({
      data: CATEGORIES.map((name) => ({ name })),
      skipDuplicates: true,
    });
    await createInitialAdmin(prisma, false, firstCountyId);
    console.log(
      `Seeded: ${await prisma.location.count()} locations, ${await prisma.category.count()} categories.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

void main();
