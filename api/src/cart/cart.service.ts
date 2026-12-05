import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { VendorStatus } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

const cartInclude = {
  items: {
    orderBy: { id: 'asc' as const },
    include: {
      product: {
        include: { vendor: { select: { id: true, businessName: true } } },
      },
    },
  },
} satisfies Prisma.CartInclude;

type CartWithItems = Prisma.CartGetPayload<{ include: typeof cartInclude }>;

type Group = {
  vendorId: number;
  vendorName: string;
  items: object[];
  subtotal: Prisma.Decimal;
};

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  // Returns the buyer's cart grouped by vendor, with totals.
  async getCart(userId: number) {
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: cartInclude,
    });
    return this.format(cart);
  }

  async addItem(userId: number, dto: AddCartItemDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
      include: { vendor: true },
    });
    if (
      !product ||
      !product.isVisible ||
      product.vendor.status !== VendorStatus.APPROVED
    ) {
      throw new NotFoundException('That product is not available');
    }

    const cartId = await this.cartIdFor(userId);
    const existing = await this.prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId, productId: product.id } },
    });

    const newQuantity = (existing?.quantity ?? 0) + dto.quantity;
    if (newQuantity > product.stock) {
      throw new BadRequestException(
        `Only ${product.stock} of "${product.name}" in stock`,
      );
    }

    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId, productId: product.id } },
      update: { quantity: newQuantity },
      create: { cartId, productId: product.id, quantity: dto.quantity },
    });
    return this.getCart(userId);
  }

  async updateItem(userId: number, itemId: number, dto: UpdateCartItemDto) {
    const item = await this.findOwnItem(userId, itemId);
    if (dto.quantity > item.product.stock) {
      throw new BadRequestException(
        `Only ${item.product.stock} of "${item.product.name}" in stock`,
      );
    }
    await this.prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: dto.quantity },
    });
    return this.getCart(userId);
  }

  async removeItem(userId: number, itemId: number) {
    const item = await this.findOwnItem(userId, itemId);
    await this.prisma.cartItem.delete({ where: { id: item.id } });
    return this.getCart(userId);
  }

  // ---------- helpers ----------

  private async cartIdFor(userId: number) {
    const cart = await this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      select: { id: true },
    });
    return cart.id;
  }

  // Only finds the item if it is in THIS buyer's cart.
  private async findOwnItem(userId: number, itemId: number) {
    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cart: { userId } },
      include: { product: true },
    });
    if (!item) {
      throw new NotFoundException('Cart item not found');
    }
    return item;
  }

  private format(cart: CartWithItems) {
    const groups = new Map<number, Group>();
    let total = new Prisma.Decimal(0);

    for (const item of cart.items) {
      const vendor = item.product.vendor;
      const lineTotal = item.product.price.mul(item.quantity);

      let group = groups.get(vendor.id);
      if (!group) {
        group = {
          vendorId: vendor.id,
          vendorName: vendor.businessName,
          items: [],
          subtotal: new Prisma.Decimal(0),
        };
        groups.set(vendor.id, group);
      }

      group.items.push({
        id: item.id,
        productId: item.productId,
        name: item.product.name,
        unit: item.product.unit,
        imageUrl: item.product.imageUrl,
        unitPrice: item.product.price.toFixed(2),
        quantity: item.quantity,
        stock: item.product.stock,
        lineTotal: lineTotal.toFixed(2),
      });
      group.subtotal = group.subtotal.plus(lineTotal);
      total = total.plus(lineTotal);
    }

    return {
      vendors: [...groups.values()].map((g) => ({
        ...g,
        subtotal: g.subtotal.toFixed(2),
      })),
      total: total.toFixed(2),
    };
  }
}