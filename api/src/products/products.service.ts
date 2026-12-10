import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client';
import { PageQueryDto } from '../common/page-query.dto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { SearchProductsDto } from './dto/search-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { distanceKm, NEARBY_KM, nearbyRule, Point } from './nearby';
import { assertCanManageProduct } from './product-rules';
import { publicProductWhere } from './visibility';

const withCategory = {
  category: { select: { id: true, name: true } },
} as const;

// What a shopper gets for one product, in the list and on its own page.
const listingSelect = {
  id: true,
  name: true,
  description: true,
  price: true,
  unit: true,
  stock: true,
  imageUrl: true,
  ...withCategory,
  vendor: {
    select: {
      id: true,
      businessName: true,
      imageUrl: true,
      latitude: true,
      longitude: true,
      location: { select: { id: true, name: true } },
    },
  },
} as const;

type Found = Prisma.ProductGetPayload<{ select: typeof listingSelect }>;

// The shop's exact position is used here and not sent to the client.
function withDistance(
  { vendor: { latitude, longitude, ...vendor }, ...product }: Found,
  point: Point | null,
) {
  return {
    ...product,
    vendor,
    distanceKm: point ? distanceKm(point, { latitude, longitude }) : 0,
  };
}

function present(item: ReturnType<typeof withDistance>, point: Point | null) {
  return {
    ...item,
    distanceKm: point ? Math.round(item.distanceKm * 100) / 100 : null,
    nearby: point ? item.distanceKm <= NEARBY_KM : null,
  };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateProductDto) {
    const vendor = await this.vendorFor(userId);
    assertCanManageProduct(vendor);
    await this.requireCategory(dto.categoryId);
    return this.prisma.product.create({
      data: {
        vendorId: vendor.id,
        categoryId: dto.categoryId,
        name: dto.name,
        description: dto.description,
        imageUrl: dto.imageUrl,
        price: dto.price,
        unit: dto.unit,
        stock: dto.stock,
      },
      include: withCategory,
    });
  }

  // The public list. publicProductWhere decides what may appear.
  async search(query: SearchProductsDto) {
    const { page, limit, scope, search, categoryId, minPrice, maxPrice } =
      query;
    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      throw new BadRequestException('minPrice is higher than maxPrice');
    }
    if (categoryId !== undefined) {
      await this.requireCategory(categoryId);
    }
    const point = await this.browsingPoint(query.locationId);

    // Every match is loaded, then ranked, then cut into pages. Fine for a
    // pilot; a large catalogue would need the database to measure distance.
    const found = await this.prisma.product.findMany({
      where: {
        ...publicProductWhere,
        categoryId,
        price: { gte: minPrice, lte: maxPrice },
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }),
      },
      select: listingSelect,
      orderBy: { id: 'desc' },
    });

    const listings = found.map((product) => withDistance(product, point));
    const ranked = point ? nearbyRule(listings, scope) : listings;
    const items = ranked
      .slice((page - 1) * limit, page * limit)
      .map((item) => present(item, point));
    return { items, page, limit, total: ranked.length };
  }

  // One public product. Anything the public may not see answers 404,
  // the same as an id that doesn't exist.
  async findOne(id: number, locationId?: number) {
    const point = await this.browsingPoint(locationId);
    const found = await this.prisma.product.findFirst({
      where: { id, ...publicProductWhere },
      select: {
        ...listingSelect,
        media: {
          orderBy: { position: 'asc' },
          select: {
            asset: {
              select: {
                url: true,
                resourceType: true,
                width: true,
                height: true,
                duration: true,
              },
            },
          },
        },
      },
    });
    if (!found) {
      throw new NotFoundException('Product not found');
    }
    return {
      ...present(withDistance(found, point), point),
      media: found.media.map(({ asset }) => asset),
    };
  }

  // The vendor's own list, hidden products included.
  async mine(userId: number, { page, limit }: PageQueryDto) {
    const vendor = await this.vendorFor(userId);
    assertCanManageProduct(vendor);
    const where = { vendorId: vendor.id };
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        include: withCategory,
        orderBy: { id: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, page, limit, total };
  }

  async update(userId: number, id: number, dto: UpdateProductDto) {
    await this.requireOwnProduct(userId, id);
    if (dto.categoryId !== undefined) {
      await this.requireCategory(dto.categoryId);
    }
    return this.prisma.product.update({
      where: { id },
      data: dto,
      include: withCategory,
    });
  }

  // Hidden, not deleted: old orders still point at this product.
  async remove(userId: number, id: number) {
    await this.requireOwnProduct(userId, id);
    await this.prisma.product.update({
      where: { id },
      data: { isVisible: false },
    });
  }

  // Only places with a map point (neighbourhoods) can measure distance.
  private async browsingPoint(locationId?: number): Promise<Point | null> {
    if (locationId === undefined) {
      return null;
    }
    const place = await this.prisma.location.findUnique({
      where: { id: locationId },
    });
    if (!place) {
      throw new NotFoundException('Location not found');
    }
    const { latitude, longitude } = place;
    return latitude === null || longitude === null
      ? null
      : { latitude, longitude };
  }

  private async vendorFor(userId: number) {
    const vendor = await this.prisma.vendor.findUnique({ where: { userId } });
    if (!vendor) {
      throw new ForbiddenException('You do not have a vendor profile');
    }
    return vendor;
  }

  private async requireOwnProduct(userId: number, id: number) {
    const vendor = await this.vendorFor(userId);
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) {
      throw new NotFoundException('Product not found');
    }
    assertCanManageProduct(vendor, product);
  }

  private async requireCategory(id: number) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) {
      throw new NotFoundException('Category not found');
    }
  }
}
