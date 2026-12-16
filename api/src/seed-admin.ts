import * as bcrypt from 'bcrypt';
import { Role } from './generated/prisma/enums';
import { PrismaService } from './prisma/prisma.service';

// The production bootstrap has no locations or catalogue fixtures.
export async function createInitialAdmin(
  prisma: PrismaService,
  required: boolean,
  locationId?: number,
) {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    if (required)
      throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD first.');
    console.log('No admin: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD.');
    return;
  }
  if (password.length < 8)
    throw new Error('SEED_ADMIN_PASSWORD needs at least 8 characters');

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Never promote an existing account or silently replace its password.
    if (required && existing.role !== Role.ADMIN)
      throw new Error('That email belongs to a non-admin account.');
    console.log('Admin account already exists. Left unchanged.');
    return;
  }
  await prisma.user.create({
    data: {
      name: 'Chiro Admin',
      email,
      password: await bcrypt.hash(password, 10),
      role: Role.ADMIN,
      ...(locationId === undefined ? {} : { locationId }),
    },
  });
  console.log('Initial admin created.');
}
