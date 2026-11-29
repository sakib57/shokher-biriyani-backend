// src/storage/providers/cloudinary.provider.ts
import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  v2 as cloudinary,
  UploadApiResponse,
  UploadApiErrorResponse,
} from 'cloudinary';
import { Readable } from 'stream';
import {
  IStorageProvider,
  UploadOptions,
  UploadResult,
} from '../interfaces/storage-provider.interface';

@Injectable()
export class CloudinaryProvider implements IStorageProvider {
  private readonly logger = new Logger(CloudinaryProvider.name);

  constructor(private configService: ConfigService) {
    // Cloudinary কনফিগারেশন
    cloudinary.config({
      cloud_name: this.configService.get('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get('CLOUDINARY_API_SECRET'),
    });
  }

  /**
   * ফাইল আপলোড করুন
   */
  async upload(
    file: Express.Multer.File,
    options?: UploadOptions,
  ): Promise<UploadResult> {
    try {
      // আপলোড অপশন সেট করুন
      const uploadOptions: any = {
        folder: options?.folder || 'uploads',
        public_id: `${Date.now()}-${file.originalname.split('.')[0]}`,
        resource_type: 'auto', // ছবি, ভিডিও ইত্যাদি অটো ডিটেক্ট
      };

      // Buffer থেকে স্ট্রিম তৈরি করুন
      const bufferStream = new Readable();
      bufferStream.push(file.buffer);
      bufferStream.push(null);

      // Cloudinary তে আপলোড করুন
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          uploadOptions,
          (error: UploadApiErrorResponse, result: UploadApiResponse) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          },
        );
        bufferStream.pipe(uploadStream);
      });

      this.logger.log(`File uploaded to Cloudinary: ${result}`);

      return {
        url: result.secure_url,
        publicId: result.public_id,
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        provider: 'cloudinary',
        metadata: {
          format: result.format,
          width: result.width,
          height: result.height,
          bytes: result.bytes,
          resourceType: result.resource_type,
          createdAt: result.created_at,
        },
      };
    } catch (error: any) {
      this.logger.error(`Cloudinary upload failed: ${error.message}`);
      throw new BadRequestException('Failed to upload to Cloudinary');
    }
  }

  /**
   * ফাইল ডিলিট করুন
   */
  async delete(publicId: string): Promise<boolean> {
    try {
      const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image', // বা 'video', 'raw'
      });

      this.logger.log(
        `File deleted from Cloudinary: ${publicId}, Result: ${result.result}`,
      );

      return result.result === 'ok' || result.result === 'not found';
    } catch (error: any) {
      this.logger.error(`Cloudinary delete failed: ${error.message}`);
      return false;
    }
  }

  /**
   * পাবলিক URL তৈরি করুন
   */
  getUrl(publicId: string): string {
    return cloudinary.url(publicId, {
      secure: true,
      fetch_format: 'auto',
      quality: 'auto',
    });
  }

  /**
   * প্রোভাইডারের নাম
   */
  getProviderName(): string {
    return 'cloudinary';
  }

  /**
   * একাধিক ফাইল ডিলিট করুন (অপশনাল)
   */
  async deleteMultiple(publicIds: string[]): Promise<boolean[]> {
    const results = await Promise.all(publicIds.map((id) => this.delete(id)));
    return results;
  }

  /**
   * ইমেজ অপশন সহ URL তৈরি করুন (অপশনাল)
   */
  getOptimizedUrl(
    publicId: string,
    options?: {
      width?: number;
      height?: number;
      quality?: number;
      format?: string;
      crop?: 'scale' | 'fit' | 'limit' | 'fill' | 'pad';
    },
  ): string {
    const transformation: any = {
      fetch_format: options?.format || 'auto',
      quality: options?.quality || 'auto',
    };

    if (options?.width || options?.height) {
      transformation.width = options.width;
      transformation.height = options.height;
      transformation.crop = options.crop || 'limit';
    }

    return cloudinary.url(publicId, {
      secure: true,
      transformation: transformation,
    });
  }
}
