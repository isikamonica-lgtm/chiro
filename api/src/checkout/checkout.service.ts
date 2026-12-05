import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { VendorStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { CheckoutDto } from './dto/checkout.dto';

const checkoutInclude = {
  orders: {
    orderBy: { id: 'asc' as const },
    include: {
      vendor: { select: { id: true, businessName: true } },
            rider: { select: { id: true, name: true } },
      items: true,
    },
  },
} satisfies Prisma.CheckoutInclude;

@Injectable()
export class CheckoutService {
  constructor(private readonly prisma: PrismaService) {}

  // Turns the buyer's cart into one checkout with one order per vendor.
  // All or nothing: if anything fails, the transaction undoes every change.
  async checkout(userId: number, dto: CheckoutDto) {
    return this.prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId },
        include: {
          items: {
            // Always take products in the same order, so two checkouts
            // can't wait on each other forever.
            orderBy: { productId: 'asc' },
            include: { product: { include: { vendor: true } } },
          },
        },
      });
      if (!cart || cart.items.length === 0) {
        throw new BadRequestException('Your cart is empty');
      }

      // 1. Take the stock. The "stock >= quantity" condition is what stops two
      //    buyers getting the last item: only one update can succeed.
      for (const item of cart.items) {
        const product = item.product;
        if (
          !product.isVisible ||
          product.vendor.status !== VendorStatus.APPROVED
        ) {
          throw new ConflictException({
            message: `"${product.name}" is no longer available. Please remove it from your cart.`,
            productId: product.id,
          });
        }
        const taken = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (taken.count === 0) {
          throw new ConflictException({
            message: `Not enough stock for "${product.name}". Please update your cart.`,
            productId: product.id,
          });
        }
      }

      // 2. Group the items by vendor: one Order per vendor.
      const byVendor = new Map<number, typeof cart.items>();
      for (const item of cart.items) {
        const list = byVendor.get(item.product.vendorId) ?? [];
        list.push(item);
        byVendor.set(item.product.vendorId, list);
      }

      const orders = [...byVendor.entries()].map(([vendorId, items]) => ({
        vendorId,
        subtotal: items.reduce(
          (sum, i) => sum.plus(i.product.price.mul(i.quantity)),
          new Prisma.Decimal(0),
        ),
        items: {
          create: items.map((i) => ({
            productId: i.productId,
            productName: i.product.name,
            unit: i.product.unit,
            unitPrice: i.product.price,
            quantity: i.quantity,
          })),
        },
      }));
      const total = orders.reduce(
        (sum, o) => sum.plus(o.subtotal),
        new Prisma.Decimal(0),
      );

      // 3. Save the checkout, then empty the cart.
      const checkout = await tx.checkout.create({
        data: {
          userId,
          deliveryAddress: dto.deliveryAddress,
          deliveryPhone: dto.deliveryPhone,
          total,
          orders: { create: orders },
        },
        include: checkoutInclude,
      });
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return checkout;
    });
  }

  // The buyer's own checkouts, newest first, with each vendor's progress.
  list(userId: number) {
    return this.prisma.checkout.findMany({
      where: { userId },
      include: checkoutInclude,
      orderBy: { id: 'desc' },
    });
  }

  async findOne(userId: number, id: number) {
    const checkout = await this.prisma.checkout.findFirst({
      where: { id, userId },
      include: checkoutInclude,
    });
    if (!checkout) {
      throw new NotFoundException('Checkout not found');
    }
    return checkout;
  }
}