import {
  IsBoolean,
  IsInt,
  IsString,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../auth/dto/clean';

export class CreateServiceCategoryDto {
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name: string;

  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Trim()
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @ValidateIf((_, value) => value !== undefined && value !== null)
  @IsInt()
  @Min(1)
  parentId?: number | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateServiceCategoryDto {
  @ValidateIf((_, value) => value !== undefined)
  @Trim()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  name?: string;

  @ValidateIf((_, value) => value !== undefined && value !== null)
  @Trim()
  @IsString()
  @MaxLength(300)
  description?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isActive?: boolean;
}
