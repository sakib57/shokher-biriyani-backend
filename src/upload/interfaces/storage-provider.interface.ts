// modules/upload/interfaces/storage-provider.interface.ts
export interface UploadOptions {
  folder?: string;
  allowedMimeTypes?: string[];
  maxSize?: number;
}

export interface UploadResult {
  url: string;
  publicId?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  provider: string;
  metadata?: Record<string, any>;
}

export interface IStorageProvider {
  upload(
    file: Express.Multer.File,
    options?: UploadOptions,
  ): Promise<UploadResult>;
  delete(deleteUrl: string): Promise<boolean>;
  getUrl(publicId: string): string;
  getProviderName(): string;
}
