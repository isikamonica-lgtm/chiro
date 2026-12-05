import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { AuthedRequest } from '../auth/authed-request';
import { Role } from '../generated/prisma/enums';
import { OrdersService } from './orders.service';

@Controller('rider/deliveries')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.RIDER)
export class RiderDeliveriesController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@Req() req: AuthedRequest) {
    return this.orders.riderList(req.user.id);
  }

  // Must stay ABOVE @Get(':id'), or "available" is read as an id.
  @Get('available')
  available() {
    return this.orders.availableDeliveries();
  }

  @Get(':id')
  one(@Req() req: AuthedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.orders.riderOne(req.user.id, id);
  }

  @Post(':id/accept')
  accept(@Req() req: AuthedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.orders.acceptDelivery(req.user.id, id);
  }

  @Patch(':id/picked-up')
  pickedUp(@Req() req: AuthedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.orders.pickUp(req.user.id, id);
  }

  @Patch(':id/delivered')
  delivered(@Req() req: AuthedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.orders.deliver(req.user.id, id);
  }
}