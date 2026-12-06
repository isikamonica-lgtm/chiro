import "dotenv/config";

import { hash } from "bcrypt";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

// Read the database connection from .env
const connectionString = process.env["DATABASE_URL"];

if (!connectionString) {
  throw new Error("DATABASE_URL is not set");
}

// Connect Prisma to PostgreSQL
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

// Find an existing location or create a new one.
async function findOrCreateLocation(
  name: string,
  level: "COUNTY" | "TOWN" | "NEIGHBOURHOOD",
  latitude: number,
  longitude: number,
  parentId: number | null = null,
) {
  const existingLocation = await prisma.location.findFirst({
    where: {
      name,
      parentId,
    },
  });

  if (existingLocation) {
    return existingLocation;
  }

  return prisma.location.create({
    data: {
      name,
      level,
      latitude,
      longitude,
      parentId,
    },
  });
}
// Create the five demo accounts.
async function createDemoUsers() {
  // Create the location hierarchy.
  const county = await findOrCreateLocation(
    "Nairobi County",
    "COUNTY",
    -1.286389,
    36.817223,
  );

  const town = await findOrCreateLocation(
    "Nairobi",
    "TOWN",
    -1.286389,
    36.817223,
    county.id,
  );

  const buyerLocation = await findOrCreateLocation(
    "Central Demo Area",
    "NEIGHBOURHOOD",
    -1.286389,
    36.817223,
    town.id,
  );

  // Hash the shared demo password.
  const passwordHash = await hash("ChiroDemo2026!", 10);

  // Create the buyer.
  const buyer = await prisma.user.upsert({
    where: { email: "buyer@chiro.test" },
    update: {
      name: "Demo Buyer",
      role: "CONSUMER",
      locationId: buyerLocation.id,
    },
    create: {
      name: "Demo Buyer",
      email: "buyer@chiro.test",
      password: passwordHash,
      role: "CONSUMER",
      locationId: buyerLocation.id,
    },
  });

  // Create vendor one.
  const vendorOneUser = await prisma.user.upsert({
    where: { email: "vendor1@chiro.test" },
    update: { name: "Demo Vendor One", role: "VENDOR" },
    create: {
      name: "Demo Vendor One",
      email: "vendor1@chiro.test",
      password: passwordHash,
      role: "VENDOR",
    },
  });

  // Create vendor two.
  const vendorTwoUser = await prisma.user.upsert({
    where: { email: "vendor2@chiro.test" },
    update: { name: "Demo Vendor Two", role: "VENDOR" },
    create: {
      name: "Demo Vendor Two",
      email: "vendor2@chiro.test",
      password: passwordHash,
      role: "VENDOR",
    },
  });

  // Create administrator.
  const admin = await prisma.user.upsert({
    where: { email: "admin@chiro.test" },
    update: { name: "Demo Admin", role: "ADMIN" },
    create: {
      name: "Demo Admin",
      email: "admin@chiro.test",
      password: passwordHash,
      role: "ADMIN",
    },
  });

  // Create rider.
  const rider = await prisma.user.upsert({
    where: { email: "rider@chiro.test" },
    update: { name: "Demo Rider", role: "RIDER" },
    create: {
      name: "Demo Rider",
      email: "rider@chiro.test",
      password: passwordHash,
      role: "RIDER",
    },
  });

  console.log("Demo users created successfully!");

  return {
    buyer,
    vendorOneUser,
    vendorTwoUser,
    admin,
    rider,
    buyerLocation,
  };
}
// Create two approved vendor profiles.
async function createDemoVendors(
  users: Awaited<ReturnType<typeof createDemoUsers>>,
) {
  const townId = users.buyerLocation.parentId;

  if (!townId) {
    throw new Error("Buyer location has no parent town");
  }

  // Vendor One: approximately 2 km from the buyer.
  const vendorOneLocation = await findOrCreateLocation(
    "Demo Vendor One Area",
    "NEIGHBOURHOOD",
    -1.2684,
    36.817223,
    townId,
  );

  // Vendor Two: approximately 4 km from the buyer.
  const vendorTwoLocation = await findOrCreateLocation(
    "Demo Vendor Two Area",
    "NEIGHBOURHOOD",
    -1.2504,
    36.817223,
    townId,
  );

  // Create Vendor One's business profile.
  const vendorOne = await prisma.vendor.upsert({
    where: { userId: users.vendorOneUser.id },
    update: {
      businessName: "Demo Shop One",
      status: "APPROVED",
      locationId: vendorOneLocation.id,
      latitude: -1.2684,
      longitude: 36.817223,
    },
    create: {
      userId: users.vendorOneUser.id,
      businessName: "Demo Shop One",
      description: "A demonstration shop selling everyday products.",
      phone: "+254700000001",
      locationId: vendorOneLocation.id,
      latitude: -1.2684,
      longitude: 36.817223,
      status: "APPROVED",
    },
  });

  // Create Vendor Two's business profile.
  const vendorTwo = await prisma.vendor.upsert({
    where: { userId: users.vendorTwoUser.id },
    update: {
      businessName: "Demo Shop Two",
      status: "APPROVED",
      locationId: vendorTwoLocation.id,
      latitude: -1.2504,
      longitude: 36.817223,
    },
    create: {
      userId: users.vendorTwoUser.id,
      businessName: "Demo Shop Two",
      description: "A demonstration shop selling household products.",
      phone: "+254700000002",
      locationId: vendorTwoLocation.id,
      latitude: -1.2504,
      longitude: 36.817223,
      status: "APPROVED",
    },
  });

  console.log("Demo vendor profiles created successfully!");

  return { vendorOne, vendorTwo };
}
// Create product categories and sample products.
async function createDemoProducts(
  vendors: Awaited<ReturnType<typeof createDemoVendors>>,
) {
  // Create or find product categories.
  const fashion = await prisma.category.upsert({
    where: { name: "Fashion" },
    update: {},
    create: { name: "Fashion" },
  });

  const household = await prisma.category.upsert({
    where: { name: "Household" },
    update: {},
    create: { name: "Household" },
  });

  // Sample products for Vendor One.
  const vendorOneProducts = [
    {
      name: "Ladies Sneakers",
      description: "Comfortable everyday sneakers.",
      price: "2500.00",
      stock: 20,
      categoryId: fashion.id,
    },
    {
      name: "Classic T-Shirt",
      description: "Casual cotton T-shirt.",
      price: "800.00",
      stock: 30,
      categoryId: fashion.id,
    },
  ];

  // Sample products for Vendor Two.
  const vendorTwoProducts = [
    {
      name: "Kitchen Storage Set",
      description: "Reusable kitchen storage containers.",
      price: "1500.00",
      stock: 15,
      categoryId: household.id,
    },
    {
      name: "Cleaning Bucket",
      description: "Durable household cleaning bucket.",
      price: "600.00",
      stock: 25,
      categoryId: household.id,
    },
  ];

  // Create or update products without duplicating them.
  async function saveProducts(
    vendorId: number,
    products: typeof vendorOneProducts,
  ) {
    for (const product of products) {
      const existingProduct = await prisma.product.findFirst({
        where: {
          vendorId,
          name: product.name,
        },
      });

      if (existingProduct) {
        await prisma.product.update({
          where: { id: existingProduct.id },
          data: product,
        });
      } else {
        await prisma.product.create({
          data: {
            ...product,
            vendorId,
          },
        });
      }
    }
  }

  await saveProducts(vendors.vendorOne.id, vendorOneProducts);
  await saveProducts(vendors.vendorTwo.id, vendorTwoProducts);

  console.log("Demo products created successfully!");
}
// Run all demo data creation functions.
async function main() {
  console.log("Starting Chiro demo data seeding...");

  // Step 1: Create users and their locations.
  const users = await createDemoUsers();

  // Step 2: Create vendor profiles.
  const vendors = await createDemoVendors(users);

  // Step 3: Create categories and products.
  await createDemoProducts(vendors);

  console.log("Chiro demo data created successfully!");
}

// Execute the seed process.
main()
  .catch((error) => {
    console.error("Error while seeding database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });