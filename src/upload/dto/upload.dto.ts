// modules/upload/dto/upload.dto.ts
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsArray, IsNumber, Min } from 'class-validator';

export class UploadOptionsDto {
  @ApiProperty({
    type: String,
    required: false,
  })
  @IsOptional()
  @IsString()
  folder?: string;

  @ApiProperty({
    type: [String],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => {
    if (Array.isArray(value)) return value;
    return value ? [value] : [];
  })
  @IsString({ each: true })
  allowedMimeTypes?: string[];

  @ApiProperty({
    type: Number,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  maxSize?: number;

  @ApiProperty({
    type: 'string',
    format: 'binary',
    required: true,
  })
  file?: any;
}

export class ProviderDto {
  @IsString()
  provider: string;
}
