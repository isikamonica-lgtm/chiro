import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isPrismaError } from '../common/prisma-errors';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  adminList() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  }

  async create(name: string) {
    try {
      return await this.prisma.category.create({ data: { name } });
    } catch (error) {
      throw this.explain(error);
    }
  }

  async rename(id: number, name: string) {
    try {
      return await this.prisma.category.update({
        where: { id },
        data: { name },
      });
    } catch (error) {
      throw this.explain(error);
    }
  }

  async remove(id: number) {
    if (await this.prisma.product.count({ where: { categoryId: id } })) {
      throw new ConflictException('This category still has products');
    }
    try {
      await this.prisma.category.delete({ where: { id } });
    } catch (error) {
      if (isPrismaError(error, 'P2003'))
        throw new ConflictException('This category still has products');
      throw this.explain(error);
    }
  }

  // Turns a database error into the right HTTP answer.
  private explain(error: unknown) {
    if (isPrismaError(error, 'P2002')) {
      return new ConflictException('This category already exists');
    }
    if (isPrismaError(error, 'P2025')) {
      return new NotFoundException('Category not found');
    }
    return error;
  }
}
