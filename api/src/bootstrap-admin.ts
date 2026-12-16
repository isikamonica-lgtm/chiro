import 'dotenv/config';
import { PrismaService } from './prisma/prisma.service';
import { createInitialAdmin } from './seed-admin';

async function main() {
  const prisma = new PrismaService();
  try {
    await createInitialAdmin(prisma, true);
  } finally {
    await prisma.$disconnect();
  }
}

void main().catch((error: unknown) => {
  console.error(
    error instanceof Error ? error.message : 'Admin bootstrap failed.',
  );
  process.exitCode = 1;
});
