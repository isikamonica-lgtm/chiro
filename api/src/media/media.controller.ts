import {
  Controller,
  Get,
  Patch,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Body,
  Req,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthedRequest } from '../auth/authed-request';
import { MediaService, uploadLimit } from './media.service';
import { UploadMediaDto } from './upload-media.dto';
import type {} from 'multer';
import { ProductGalleryDto, StorePhotoDto } from './save-media.dto';

@Controller('media')
@UseGuards(JwtAuthGuard)
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: uploadLimit, files: 1, fields: 1, fieldSize: 100 },
    }),
  )
  upload(
    @Req() request: AuthedRequest,
    @Body() dto: UploadMediaDto,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.media.upload(request.user, dto.purpose, file);
  }

  @Get('products/:id')
  gallery(
    @Req() request: AuthedRequest,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.media.gallery(request.user, id);
  }

  @Patch('products/:id')
  saveGallery(
    @Req() request: AuthedRequest,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ProductGalleryDto,
  ) {
    return this.media.saveGallery(request.user, id, dto.assetIds);
  }

  @Patch('store')
  saveStore(@Req() request: AuthedRequest, @Body() dto: StorePhotoDto) {
    return this.media.saveStorePhoto(request.user, dto.assetId);
  }
}
