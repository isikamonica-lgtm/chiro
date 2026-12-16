import { Prisma } from '../generated/prisma/client';

// P2002 = duplicate value; P2003 = linked row; P2025 = row to change is gone.
export const isPrismaError = (error: unknown, code: 'P2002' | 'P2003' | 'P2025') =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
