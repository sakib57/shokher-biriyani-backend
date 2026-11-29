import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsMongoId,
  MinLength,
} from 'class-validator';

export class AddressDto {
  @ApiProperty() @IsString() label: string;
  @ApiProperty() @IsString() fullName: string;
  @ApiProperty() @IsString() phone: string;
  @ApiProperty() @IsString() street: string;
  @ApiProperty() @IsString() area: string;
  @ApiProperty() @IsString() city: string;
  @ApiProperty() @IsString() district: string;
  @ApiPropertyOptional() @IsOptional() @IsString() postalCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isDefault?: boolean;
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  email?: string;
}

export class ChangePasswordDto {
  @IsString()
  currentPassword: string;

  @IsString()
  @MinLength(6)
  newPassword: string;
}

export class UpdateWishlistDto {
  @ApiProperty() @IsMongoId() productId: string;
}
