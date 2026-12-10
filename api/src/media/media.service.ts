import { randomUUID } from 'node:crypto';
import {
  BadGatewayException,
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  v2 as cloudinary,
  type UploadApiResponse,
  type UploadApiOptions,
} from 'cloudinary';
import { Role } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { MediaPurpose } from './upload-media.dto';
import type {} from 'multer';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const videoTypes = ['video/mp4', 'video/webm'];
const imageLimit = 5 * 1024 * 1024;
export const uploadLimit = 20 * 1024 * 1024;

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  constructor(private readonly prisma: PrismaService) {}

  private credentials() {
    const cloud_name = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const api_key = process.env.CLOUDINARY_API_KEY?.trim();
    const api_secret = process.env.CLOUDINARY_API_SECRET?.trim();
    if (!cloud_name || !api_key || !api_secret) {
      throw new ServiceUnavailableException(
        'Media uploads are not configured yet.',
      );
    }
    return { cloud_name, api_key, api_secret };
  }

  async upload(
    owner: { id: number; role: Role },
    purpose: MediaPurpose,
    file?: Express.Multer.File,
  ) {
    if (!Object.values(MediaPurpose).includes(purpose))
      throw new BadRequestException('Choose a supported media purpose.');
    if (
      purpose !== MediaPurpose.PROFILE &&
      owner.role !== Role.VENDOR &&
      owner.role !== Role.ADMIN
    ) {
      throw new ForbiddenException(
        'Only vendors and admins can upload shop or product media.',
      );
    }
    if (!file?.buffer.length)
      throw new BadRequestException('Choose a file to upload.');
    const video = videoTypes.includes(file.mimetype);
    if (!imageTypes.includes(file.mimetype) && !video)
      throw new BadRequestException('Choose JPG, PNG, WebP, MP4 or WebM.');
    if (video && purpose !== MediaPurpose.PRODUCT)
      throw new BadRequestException('Profile and store photos must be images.');
    if (file.buffer.length > (video ? uploadLimit : imageLimit)) {
      throw new BadRequestException(
        video
          ? 'Videos must be 20 MB or smaller.'
          : 'Images must be 5 MB or smaller.',
      );
    }
    const credentials = this.credentials();
    const resourceType = video ? 'video' : 'image';
    const options: UploadApiOptions = {
      ...credentials,
      resource_type: resourceType,
      public_id: `chiro/users/${owner.id}/${purpose}/${randomUUID()}`,
      overwrite: false,
      allowed_formats: video ? ['mp4', 'webm'] : ['jpg', 'png', 'webp'],
      timeout: 120000,
    };
    let result: UploadApiResponse;
    try {
      result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          options,
          (error, response) => {
            if (error || !response) reject(error ?? new Error('Upload failed'));
            else resolve(response);
          },
        );
        stream.on('error', () => reject(new Error('Upload failed')));
        stream.end(file.buffer);
      });
    } catch (error) {
      const status = (error as { http_code?: number } | null)?.http_code;
      if (status === 401 || status === 403) {
        this.logger.warn('Cloudinary rejected the media configuration.');
        throw new ServiceUnavailableException(
          'Media uploads are not configured correctly yet. Please try again later.',
        );
      }
      throw new BadGatewayException(
        'The media upload failed. Please try again.',
      );
    }

    try {
      if (
        result.resource_type !== resourceType ||
        !(video ? ['mp4', 'webm'] : ['jpg', 'png', 'webp']).includes(
          result.format,
        ) ||
        result.bytes > (video ? uploadLimit : imageLimit) ||
        (video && (result.duration ?? 0) > 120)
      ) {
        throw new BadRequestException(
          'The file exceeds the allowed media type, size or two-minute video limit.',
        );
      }
      const asset = await this.prisma.mediaAsset.create({
        data: {
          ownerId: owner.id,
          purpose,
          publicId: result.public_id,
          url: result.secure_url,
          resourceType,
          format: result.format,
          bytes: result.bytes,
          width: result.width,
          height: result.height,
          duration: video ? result.duration : undefined,
        },
      });
      return {
        id: asset.id,
        publicId: asset.publicId,
        url: asset.url,
        resourceType: asset.resourceType,
        format: asset.format,
        bytes: asset.bytes,
        width: asset.width,
        height: asset.height,
        duration: asset.duration,
      };
    } catch (error) {
      // Do not leave a Cloudinary file behind when validation or database storage fails.
      try {
        await cloudinary.uploader.destroy(result.public_id, {
          ...credentials,
          resource_type: result.resource_type === 'video' ? 'video' : 'image',
        });
      } catch {
        this.logger.warn(
          'Uploaded media could not be cleaned up after a failed save.',
        );
      }
      throw error;
    }
  }

  async assertProfilePhoto(ownerId: number, url: string) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: {
        ownerId,
        url,
        purpose: MediaPurpose.PROFILE,
        resourceType: 'image',
      },
      select: { id: true },
    });
    if (!asset)
      throw new BadRequestException(
        'Upload your profile photo before saving it.',
      );
  }

  private assertVendor(owner: { role: Role }) {
    if (owner.role !== Role.VENDOR && owner.role !== Role.ADMIN)
      throw new ForbiddenException(
        'Only vendors can manage store and product media.',
      );
  }

  private async ownProduct(
    owner: { id: number; role: Role },
    productId: number,
  ) {
    this.assertVendor(owner);
    const product = await this.prisma.product.findFirst({
      where: { id: productId, vendor: { userId: owner.id } },
      include: { vendor: { select: { status: true } } },
    });
    if (!product) throw new NotFoundException('Product not found.');
    if (product.vendor.status !== 'APPROVED')
      throw new ForbiddenException(
        'Your shop must be approved before managing products.',
      );
    return product;
  }

  async gallery(owner: { id: number; role: Role }, productId: number) {
    await this.ownProduct(owner, productId);
    const rows = await this.prisma.productMedia.findMany({
      where: { productId },
      orderBy: { position: 'asc' },
      include: { asset: true },
    });
    return rows.map(({ asset }) => ({
      id: asset.id,
      publicId: asset.publicId,
      url: asset.url,
      resourceType: asset.resourceType,
      format: asset.format,
      bytes: asset.bytes,
      width: asset.width,
      height: asset.height,
      duration: asset.duration,
    }));
  }

  async saveGallery(
    owner: { id: number; role: Role },
    productId: number,
    assetIds: string[],
  ) {
    await this.ownProduct(owner, productId);
    if (
      !Array.isArray(assetIds) ||
      assetIds.length > 6 ||
      new Set(assetIds).size !== assetIds.length
    )
      throw new BadRequestException(
        'Choose up to six different product files.',
      );
    const assets = assetIds.length
      ? await this.prisma.mediaAsset.findMany({
          where: {
            id: { in: assetIds },
            ownerId: owner.id,
            purpose: MediaPurpose.PRODUCT,
          },
        })
      : [];
    if (assets.length !== assetIds.length)
      throw new BadRequestException(
        'Choose product files uploaded by your account.',
      );
    const first = assets.find((asset) => asset.id === assetIds[0]);
    if (first && first.resourceType !== 'image')
      throw new BadRequestException(
        'The first product file must be a photo for the product cover.',
      );
    await this.prisma.$transaction([
      this.prisma.productMedia.deleteMany({ where: { productId } }),
      ...(assetIds.length
        ? [
            this.prisma.productMedia.createMany({
              data: assetIds.map((assetId, position) => ({
                productId,
                assetId,
                position,
              })),
            }),
          ]
        : []),
      this.prisma.product.update({
        where: { id: productId },
        data: { imageUrl: first?.url ?? null },
      }),
    ]);
    return this.gallery(owner, productId);
  }

  async saveStorePhoto(
    owner: { id: number; role: Role },
    assetId: string | null,
  ) {
    this.assertVendor(owner);
    const vendor = await this.prisma.vendor.findUnique({
      where: { userId: owner.id },
      select: { id: true },
    });
    if (!vendor)
      throw new NotFoundException(
        'Create your store profile before adding its photo.',
      );
    const asset = assetId
      ? await this.prisma.mediaAsset.findFirst({
          where: {
            id: assetId,
            ownerId: owner.id,
            purpose: MediaPurpose.STORE,
            resourceType: 'image',
          },
        })
      : null;
    if (assetId && !asset)
      throw new BadRequestException(
        'Choose a store photo uploaded by your account.',
      );
    return this.prisma.vendor.update({
      where: { id: vendor.id },
      data: { imageUrl: asset?.url ?? null },
      select: { id: true, imageUrl: true },
    });
  }
}
