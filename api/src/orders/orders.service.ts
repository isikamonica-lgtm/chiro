import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { OrderStatus, Role } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';

// What every order response contains: pickup (vendor), drop-off (buyer), rider, items.
const orderInclude = {
  vendor: {
    select: {
      id: true,
      businessName: true,
      phone: true,
      latitude: true,
      longitude: true,
      location: { select: { name: true } },
    },
  },
  rider: { select: { id: true, name: true } },
  checkout: {
    select: {
      id: true,
      deliveryAddress: true,
      deliveryPhone: true,
      user: { select: { id: true, name: true } },
    },
  },
  items: true,
} satisfies Prisma.OrderInclude;

// What an unassigned tasker may see before accepting (no buyer details).
const availableInclude = {
  vendor: {
    select: {
      id: true,
      businessName: true,
      location: { select: { name: true } },
    },
  },
    items: { select: { productName: true, quantity: true, unit: true } },
} satisfies Prisma.OrderInclude;

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- admin ----------

  adminList(status?: string, unassigned?: string) {
    if (status && !(status in OrderStatus)) {
      throw new BadRequestException(
        `status must be one of: ${Object.values(OrderStatus).join(', ')}`,
      );
    }
    return this.prisma.order.findMany({
      where: {
        ...(status ? { status: status as OrderStatus } : {}),
        ...(unassigned === 'true' ? { riderId: null } : {}),
      },
      include: orderInclude,
      orderBy: { id: 'desc' },
    });
  }

  async adminOne(id: number) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: orderInclude,
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    return order;
  }

  listRiders() {
    return this.prisma.user.findMany({
      where: { role: Role.RIDER, isActive: true },
      select: { id: true, name: true, email: true },
      orderBy: { id: 'asc' },
    });
  }

  async assignRider(orderId: number, riderId: number) {
    const order = await this.adminOne(orderId);
    if (
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.CANCELLED
    ) {
      throw new ConflictException(`This order is already ${order.status}`);
    }
    const rider = await this.prisma.user.findFirst({
      where: { id: riderId, role: Role.RIDER, isActive: true },
    });
    if (!rider) {
      throw new BadRequestException('That user is not an active tasker');
    }
    return this.prisma.order.update({
      where: { id: orderId },
      data: { riderId },
      include: orderInclude,
    });
  }

  // ---------- vendor ----------

  async vendorList(userId: number) {
    const vendor = await this.vendorFor(userId);
    return this.prisma.order.findMany({
      where: { vendorId: vendor.id },
      include: orderInclude,
      orderBy: { id: 'desc' },
    });
  }

  async markReady(userId: number, orderId: number) {
    const vendor = await this.vendorFor(userId);
    return this.move(
      { id: orderId, vendorId: vendor.id },
      OrderStatus.PENDING,
      OrderStatus.READY,
    );
  }

  // ---------- rider ----------

  riderList(userId: number) {
    return this.prisma.order.findMany({
      where: { riderId: userId, status: { not: OrderStatus.CANCELLED } },
      include: orderInclude,
      orderBy: { id: 'desc' },
    });
  }

  async riderOne(userId: number, id: number) {
    const order = await this.prisma.order.findFirst({
      where: { id, riderId: userId },
      include: orderInclude,
    });
    if (!order) {
      throw new NotFoundException('Delivery not found');
    }
    return order;
  }

  pickUp(userId: number, id: number) {
    return this.move(
      { id, riderId: userId },
      OrderStatus.READY,
      OrderStatus.PICKED_UP,
    );
  }

  deliver(userId: number, id: number) {
    return this.move(
      { id, riderId: userId },
      OrderStatus.PICKED_UP,
      OrderStatus.DELIVERED,
      { deliveredAt: new Date() },
    );
  }

  // Unassigned deliveries a tasker could accept.
  availableDeliveries() {
    return this.prisma.order.findMany({
      where: {
        riderId: null,
        status: { in: [OrderStatus.PENDING, OrderStatus.READY] },
      },
      include: availableInclude,
      orderBy: { id: 'asc' },
    });
  }

  async acceptDelivery(userId: number, orderId: number) {
    await this.prisma.$transaction(async (tx) => {
      // Lock this tasker's row: two quick accepts by the SAME tasker line up
      // one behind the other, so they cannot both pass the "one active" check.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;

      const tasker = await tx.user.findFirst({
        where: { id: userId, role: Role.RIDER, isActive: true },
      });
      if (!tasker) {
        throw new ForbiddenException('Only an active tasker can accept deliveries');
      }

      const active = await tx.order.count({
        where: {
          riderId: userId,
          status: {
            in: [OrderStatus.PENDING, OrderStatus.READY, OrderStatus.PICKED_UP],
          },
        },
      });
      if (active > 0) {
        throw new ConflictException(
          'Finish your current delivery before accepting another one',
        );
      }

      // One conditional update: it only succeeds if nobody has taken it yet.
      const taken = await tx.order.updateMany({
        where: {
          id: orderId,
          riderId: null,
          status: { in: [OrderStatus.PENDING, OrderStatus.READY] },
        },
        data: { riderId: userId },
      });
      if (taken.count === 0) {
        const exists = await tx.order.findUnique({
          where: { id: orderId },
          select: { id: true },
        });
        if (!exists) {
          throw new NotFoundException('Delivery not found');
        }
        throw new ConflictException(
          'This delivery was already taken or is no longer available',
        );
      }
    });
    // Now it is theirs, so they can see the full details.
    return this.riderOne(userId, orderId);
  }

  // ---------- helpers ----------

  private async vendorFor(userId: number) {
    const vendor = await this.prisma.vendor.findUnique({ where: { userId } });
    if (!vendor) {
      throw new ForbiddenException('You do not have a vendor profile');
    }
    return vendor;
  }

  // Moves an order from one status to the next. "where" holds who is allowed
  // to touch it (the vendor or the rider). The status is checked inside the
  // same update, so a status can't be skipped, even by two quick requests.
  private async move(
    where: Prisma.OrderWhereInput,
    from: OrderStatus,
    to: OrderStatus,
    extra: Prisma.OrderUpdateManyMutationInput = {},
  ) {
    const changed = await this.prisma.order.updateMany({
      where: { ...where, status: from },
      data: { status: to, ...extra },
    });
    if (changed.count === 0) {
      const order = await this.prisma.order.findFirst({ where });
      if (!order) {
        throw new NotFoundException('Order not found');
      }
      throw new ConflictException(
        `This order is ${order.status}. It must be ${from} for this step.`,
      );
    }
    return this.prisma.order.findFirst({ where, include: orderInclude });
  }
}