// modules/upload/upload.module.ts
import { Module } from '@nestjs/common';
import { UploadController } from './upload.controller';
import { UploadService } from './upload.service';
import { LocalStorageProvider } from './providers/local-storage.provider';
import { S3StorageProvider } from './providers/s3-storage.provider';
import { CloudinaryProvider } from './providers/cloudinary-storage.provider';

const storageProviders = [
  LocalStorageProvider,
  S3StorageProvider,
  CloudinaryProvider,
];

@Module({
  controllers: [UploadController],
  providers: [
    ...storageProviders,
    UploadService,
    {
      provide: 'STORAGE_PROVIDERS',
      useFactory: (...providers: any[]) => providers,
      inject: storageProviders,
    },
  ],
  exports: [UploadService],
})
export class UploadModule {}
