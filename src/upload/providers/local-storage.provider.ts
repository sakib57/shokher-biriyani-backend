import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs/promises';
import * as path from 'path';
import {
  IStorageProvider,
  UploadOptions,
  UploadResult,
} from '../interfaces/storage-provider.interface';

@Injectable()
export class LocalStorageProvider implements IStorageProvider {
  private readonly logger = new Logger(LocalStorageProvider.name);
  private readonly uploadDir: string;
  private readonly baseUrl: string;

  constructor(private configService: ConfigService) {
    this.uploadDir = this.configService.get('UPLOAD_DIR', './uploads');
    this.baseUrl = this.configService.get('BASE_URL', 'http://localhost:3000');
    this.ensureUploadDir();
  }

  private async ensureUploadDir() {
    try {
      await fs.access(this.uploadDir);
    } catch {
      await fs.mkdir(this.uploadDir, { recursive: true });
    }
  }

  async upload(
    file: Express.Multer.File,
    options?: UploadOptions,
  ): Promise<UploadResult> {
    try {
      const folder = options?.folder || 'general';
      const targetDir = path.join(this.uploadDir, folder);
      await fs.mkdir(targetDir, { recursive: true });

      const fileName = `${Date.now()}-${file.originalname}`;
      const filePath = path.join(targetDir, fileName);

      await fs.writeFile(filePath, file.buffer);

      const url = `${this.baseUrl}/uploads/${folder}/${fileName}`;

      return {
        url,
        publicId: filePath,
        fileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype,
        provider: 'local',
      };
    } catch (error: any) {
      this.logger.error(`Local upload failed: ${error.message}`);
      throw new Error('Failed to upload locally');
    }
  }

  async delete(publicId: string): Promise<boolean> {
    try {
      await fs.unlink(publicId);
      return true;
    } catch (error: any) {
      this.logger.error(`Local deletion failed: ${error.message}`);
      return false;
    }
  }

  getUrl(publicId: string): string {
    return `${this.baseUrl}/uploads/${path.basename(publicId)}`;
  }

  getProviderName(): string {
    return 'local';
  }
}
