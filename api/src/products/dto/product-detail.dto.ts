import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { MAX_ID, QueryNumber } from './search-products.dto';

// GET /products/12
export class ProductIdDto {
  @QueryNumber()
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  id!: number;
}

// ?locationId=7, the place the shopper is browsing from.
export class ProductDetailQueryDto {
  @IsOptional()
  @QueryNumber()
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  locationId?: number;
}
