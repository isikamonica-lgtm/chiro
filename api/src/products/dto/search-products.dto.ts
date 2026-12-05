import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../auth/dto/clean';
import { PageQueryDto } from '../../common/page-query.dto';
import type { Scope } from '../nearby';

// The largest id the database's integer column can hold.
export const MAX_ID = 2_147_483_647;

// A number from the address. An empty box ("maxPrice=") counts as not sent,
// because Number('') would be 0.
export const QueryNumber = () =>
  Transform(({ value }: { value: unknown }) =>
    value === '' ? undefined : Number(value),
  );

// GET /products?locationId=7&search=sukuma&maxPrice=100&scope=all
export class SearchProductsDto extends PageQueryDto {
  // The place the shopper is browsing from.
  @IsOptional()
  @QueryNumber()
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  locationId?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @QueryNumber()
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  categoryId?: number;

  @IsOptional()
  @QueryNumber()
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @QueryNumber()
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @IsIn(['nearby', 'all'])
  scope: Scope = 'nearby';
}
