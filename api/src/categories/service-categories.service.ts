import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isPrismaError } from '../common/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateServiceCategoryDto,
  UpdateServiceCategoryDto,
} from './service-category.dto';

function slugify(name: string) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class ServiceCategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  adminList() {
    return this.prisma.serviceCategory.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { children: true } } },
    });
  }

  publicList() {
    return this.prisma.serviceCategory.findMany({
      where: { parentId: null, isActive: true },
      orderBy: { name: 'asc' },
      include: {
        children: {
          where: { isActive: true },
          orderBy: { name: 'asc' },
        },
      },
    });
  }

  async create(dto: CreateServiceCategoryDto) {
    const parentId = dto.parentId ?? null;
    let parentSlug = '';
    if (parentId !== null) {
      const parent = await this.prisma.serviceCategory.findUnique({
        where: { id: parentId },
      });
      if (!parent) throw new NotFoundException('Parent category not found');
      if (parent.parentId !== null)
        throw new BadRequestException('Choose a top-level service category.');
      parentSlug = `${parent.slug}-`;
    }
    await this.assertUniqueName(dto.name, parentId);
    const slug = parentSlug + slugify(dto.name);
    if (!slugify(dto.name))
      throw new BadRequestException('Use a name with letters or numbers.');
    try {
      return await this.prisma.serviceCategory.create({
        data: {
          name: dto.name,
          slug,
          description: dto.description || null,
          isActive: dto.isActive ?? true,
          parentId,
        },
      });
    } catch (error) {
      this.explain(error);
    }
  }

  async update(id: number, dto: UpdateServiceCategoryDto) {
    const current = await this.prisma.serviceCategory.findUnique({
      where: { id },
    });
    if (!current) throw new NotFoundException('Service category not found');
    if (
      dto.name === undefined &&
      dto.description === undefined &&
      dto.isActive === undefined
    )
      throw new BadRequestException('Choose a field to update.');
    if (dto.name !== undefined)
      await this.assertUniqueName(dto.name, current.parentId, id);
    try {
      return await this.prisma.serviceCategory.update({
        where: { id },
        data: {
          ...(dto.name === undefined ? {} : { name: dto.name }),
          ...(dto.description === undefined
            ? {}
            : { description: dto.description || null }),
          ...(dto.isActive === undefined ? {} : { isActive: dto.isActive }),
        },
      });
    } catch (error) {
      this.explain(error);
    }
  }

  async remove(id: number) {
    const current = await this.prisma.serviceCategory.findUnique({
      where: { id },
      include: { _count: { select: { children: true } } },
    });
    if (!current) throw new NotFoundException('Service category not found');
    if (current._count.children)
      throw new ConflictException('Delete its subcategories first.');
    try {
      await this.prisma.serviceCategory.delete({ where: { id } });
    } catch (error) {
      if (isPrismaError(error, 'P2003'))
        throw new ConflictException('This category is in use.');
      this.explain(error);
    }
  }

  private async assertUniqueName(
    name: string,
    parentId: number | null,
    exceptId?: number,
  ) {
    const existing = await this.prisma.serviceCategory.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        parentId,
        ...(exceptId === undefined ? {} : { id: { not: exceptId } }),
      },
      select: { id: true },
    });
    if (existing)
      throw new ConflictException(
        'A category with this name already exists here.',
      );
  }

  private explain(error: unknown): never {
    if (isPrismaError(error, 'P2002'))
      throw new ConflictException('This service category already exists.');
    if (isPrismaError(error, 'P2025'))
      throw new NotFoundException('Service category not found');
    throw error;
  }
}
