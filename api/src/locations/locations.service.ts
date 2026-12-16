import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { LocationLevel } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLocationDto, UpdateLocationDto } from './location-input.dto';

@Injectable()
export class LocationsService {
  constructor(private readonly prisma: PrismaService) {}

  // One level of the tree: the counties, or the children of parentId.
  async list(parentId?: number) {
    if (parentId !== undefined) {
      const parent = await this.prisma.location.findUnique({
        where: { id: parentId },
      });
      if (!parent) {
        throw new NotFoundException('Location not found');
      }
    }
    return this.prisma.location.findMany({
      where: { parentId: parentId ?? null },
      orderBy: { name: 'asc' },
    });
  }

  // Admin view includes usage counts so the UI can explain deletion limits.
  adminList() {
    return this.prisma.location.findMany({
      orderBy: [{ level: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { children: true, users: true, vendors: true } },
      },
    });
  }

  async create(dto: CreateLocationDto) {
    const parentId = dto.parentId ?? null;
    await this.assertParent(dto.level, parentId);
    this.assertPoint(dto.level, dto.latitude, dto.longitude, true);
    await this.assertUnique(dto.name, parentId);
    try {
      return await this.prisma.location.create({
        data: {
          name: dto.name,
          level: dto.level,
          parentId,
          latitude: dto.latitude ?? null,
          longitude: dto.longitude ?? null,
        },
      });
    } catch (error) {
      this.explainWrite(error);
    }
  }

  async update(id: number, dto: UpdateLocationDto) {
    const current = await this.prisma.location.findUnique({ where: { id } });
    if (!current) throw new NotFoundException('Location not found');
    if (
      dto.name === undefined &&
      dto.latitude === undefined &&
      dto.longitude === undefined
    )
      throw new BadRequestException('Choose a name or map point to update.');
    const changesPoint =
      dto.latitude !== undefined || dto.longitude !== undefined;
    if (changesPoint)
      this.assertPoint(current.level, dto.latitude, dto.longitude, true);
    if (dto.name !== undefined)
      await this.assertUnique(dto.name, current.parentId, id);
    try {
      return await this.prisma.location.update({
        where: { id },
        data: {
          ...(dto.name === undefined ? {} : { name: dto.name }),
          ...(changesPoint
            ? { latitude: dto.latitude, longitude: dto.longitude }
            : {}),
        },
      });
    } catch (error) {
      this.explainWrite(error);
    }
  }

  async remove(id: number) {
    try {
      await this.prisma.$transaction(async (tx) => {
        // Lock the row so another write cannot attach to it during the checks.
        const rows = await tx.$queryRaw<Array<{ id: number }>>`
          SELECT id FROM "Location" WHERE id = ${id} FOR UPDATE
        `;
        if (!rows.length) throw new NotFoundException('Location not found');
        const children = await tx.location.count({ where: { parentId: id } });
        const users = await tx.user.count({ where: { locationId: id } });
        const vendors = await tx.vendor.count({ where: { locationId: id } });
        if (children || users || vendors)
          throw new ConflictException(
            'This area is in use: ' +
              children +
              ' child areas, ' +
              users +
              ' users and ' +
              vendors +
              ' vendors. Move or remove those records first.',
          );
        await tx.location.delete({ where: { id } });
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      )
        throw new ConflictException(
          'This area is in use. Refresh and check its linked records.',
        );
      throw error;
    }
  }

  private async assertParent(level: LocationLevel, parentId: number | null) {
    if (level === LocationLevel.COUNTY) {
      if (parentId !== null)
        throw new BadRequestException('Counties cannot have a parent area.');
      return;
    }
    if (parentId === null)
      throw new BadRequestException('Choose a parent area.');
    const parent = await this.prisma.location.findUnique({
      where: { id: parentId },
    });
    if (!parent) throw new NotFoundException('Parent area not found');
    const expected =
      level === LocationLevel.TOWN ? LocationLevel.COUNTY : LocationLevel.TOWN;
    if (parent.level !== expected)
      throw new BadRequestException(
        'Choose a ' + expected.toLowerCase() + ' as the parent of this area.',
      );
  }

  private assertPoint(
    level: LocationLevel,
    latitude?: number,
    longitude?: number,
    required = false,
  ) {
    if (level === LocationLevel.NEIGHBOURHOOD) {
      if (
        (required && (latitude === undefined || longitude === undefined)) ||
        (latitude !== undefined) !== (longitude !== undefined)
      )
        throw new BadRequestException(
          'Provide both coordinates for the neighbourhood centre.',
        );
      return;
    }
    if (latitude !== undefined || longitude !== undefined)
      throw new BadRequestException('Only neighbourhoods need a map centre.');
  }

  private async assertUnique(
    name: string,
    parentId: number | null,
    exceptId?: number,
  ) {
    const existing = await this.prisma.location.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        parentId,
        ...(exceptId === undefined ? {} : { id: { not: exceptId } }),
      },
      select: { id: true },
    });
    if (existing)
      throw new ConflictException(
        'An area with this name already exists under the same parent.',
      );
  }

  private explainWrite(error: unknown): never {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    )
      throw new ConflictException(
        'An area with this name already exists under the same parent.',
      );
    throw error;
  }
}
