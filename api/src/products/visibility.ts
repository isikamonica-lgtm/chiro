import { type Prisma } from '../generated/prisma/client';

// What the public may see. Search and the single product page both use it,
// so a product can't be hidden in one and open in the other.
export const publicProductWhere = {
  isVisible: true,
  vendor: {
    status: 'APPROVED',
    user: { isActive: true },
  },
} satisfies Prisma.ProductWhereInput;
