import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import {
  IStorageProvider,
  UploadOptions,
  UploadResult,
} from './interfaces/storage-provider.interface';

@Injectable()
export class UploadService {
  private providers: Map<string, IStorageProvider> = new Map();

  constructor(
    @Inject('STORAGE_PROVIDERS')
    private readonly storageProviders: IStorageProvider[],
  ) {
    // Register all providers
    storageProviders.forEach((provider) => {
      this.providers.set(provider.getProviderName(), provider);
    });
  }

  async uploadFile(
    file: Express.Multer.File,
    providerName: string = 'local',
    options?: UploadOptions,
  ): Promise<UploadResult> {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const provider = this.providers.get(providerName);
    if (!provider) {
      throw new BadRequestException(`Provider ${providerName} not found`);
    }

    // Validate file type
    if (
      options?.allowedMimeTypes &&
      !options.allowedMimeTypes.includes(file.mimetype)
    ) {
      throw new BadRequestException(`File type ${file.mimetype} not allowed`);
    }

    // Validate file size
    if (options?.maxSize && file.size > options.maxSize) {
      throw new BadRequestException(
        `File size exceeds ${options.maxSize} bytes`,
      );
    }

    return provider.upload(file, options);
  }

  async uploadMultipleFiles(
    files: Express.Multer.File[],
    providerName: string = 'local',
    options?: UploadOptions,
  ): Promise<UploadResult[]> {
    const uploadPromises = files.map((file) =>
      this.uploadFile(file, providerName, options),
    );
    return Promise.all(uploadPromises);
  }

  async deleteFile(
    encodedPublicId: string,
    providerName: string,
  ): Promise<boolean> {
    const provider = this.providers.get(providerName);
    const publicId = decodeURIComponent(encodedPublicId);
    if (!provider) {
      throw new NotFoundException(`Provider ${providerName} not found`);
    }
    return provider.delete(publicId);
  }

  async switchProvider(
    file: Express.Multer.File,
    fromProvider: string,
    toProvider: string,
  ): Promise<UploadResult> {
    // Download from source provider and upload to target
    // Implementation depends on your needs
    throw new Error('Method not implemented');
  }

  getAvailableProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}
