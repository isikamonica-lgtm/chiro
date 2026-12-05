import { Controller, Get, Param, Query } from '@nestjs/common';
import { ProductDetailQueryDto, ProductIdDto } from './dto/product-detail.dto';
import { SearchProductsDto } from './dto/search-products.dto';
import { ProductsService } from './products.service';

// Public: no login needed to look around.
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get()
  search(@Query() query: SearchProductsDto) {
    return this.products.search(query);
  }

  @Get(':id')
  findOne(
    @Param() { id }: ProductIdDto,
    @Query() { locationId }: ProductDetailQueryDto,
  ) {
    return this.products.findOne(id, locationId);
  }
}
