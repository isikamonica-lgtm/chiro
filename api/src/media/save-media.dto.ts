import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsUUID,
  ValidateIf,
} from 'class-validator';

export class ProductGalleryDto {
  @IsArray()
  @ArrayMaxSize(6)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  assetIds: string[];
}

export class StorePhotoDto {
  @ValidateIf((_, value) => value !== null)
  @IsUUID('4')
  assetId: string | null;
}
