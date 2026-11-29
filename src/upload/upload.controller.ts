import {
  Controller,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
  Body,
  Query,
  Delete,
  Param,
  BadRequestException,
  Get,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { UploadService } from './upload.service';
import { UploadOptionsDto } from './dto/upload.dto';
import { ApiConsumes, ApiQuery } from '@nestjs/swagger';

@Controller('upload')
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @ApiQuery({ name: 'provider', required: false })
  @ApiConsumes('multipart/form-data')
  @Post('single')
  @UseInterceptors(FileInterceptor('file'))
  async uploadSingle(
    @UploadedFile() file: Express.Multer.File,
    @Body() options: UploadOptionsDto,
    @Query('provider') provider?: string,
  ) {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    return this.uploadService.uploadFile(file, provider || 'local', {
      folder: options.folder,
      allowedMimeTypes: options.allowedMimeTypes,
      maxSize: options.maxSize,
    });
  }

  @Post('multiple')
  @UseInterceptors(FilesInterceptor('files', 10))
  async uploadMultiple(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() options: UploadOptionsDto,
    @Query('provider') provider?: string,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('At least one file is required');
    }

    return this.uploadService.uploadMultipleFiles(files, provider || 'local', {
      folder: options.folder,
      allowedMimeTypes: options.allowedMimeTypes,
      maxSize: options.maxSize,
    });
  }

  @Delete(':provider/:publicId')
  async deleteFile(
    @Param('provider') provider: string,
    @Param('publicId') publicId: string,
  ) {
    return this.uploadService.deleteFile(publicId, provider);
  }

  @Get('providers')
  getProviders() {
    return {
      providers: this.uploadService.getAvailableProviders(),
    };
  }
}
