// ════════════════════════════════════════════════════════════
//  AUTH MODULE  (all in one file for clarity)
// ════════════════════════════════════════════════════════════

// ─── DTOs ────────────────────────────────────────────────────────────────────
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  IsOptional,
  IsMobilePhone,
  Matches,
  Length,
} from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Md. Rafiqul Islam' })
  @IsString()
  @MaxLength(80)
  name: string;

  @ApiProperty({ example: 'rafiq@email.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: '01711000001' })
  @IsMobilePhone(
    'bn-BD',
    {},
    { message: 'Enter a valid Bangladeshi phone number' },
  )
  phone: string;

  @ApiProperty({ example: 'Secret@123', minLength: 6 })
  @IsString()
  @MinLength(6)
  @MaxLength(50)
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: 'rafiq@email.com' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Secret@123' })
  @IsString()
  @MinLength(6)
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  refreshToken: string;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'rafiq@email.com' })
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty()
  @IsString()
  token: string;

  @ApiProperty({ minLength: 6 })
  @IsString()
  @MinLength(6)
  newPassword: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  currentPassword: string;

  @ApiProperty({ minLength: 6 })
  @IsString()
  @MinLength(6)
  newPassword: string;
}

export class SendOtpDto {
  @ApiProperty({
    type: String,
    example: '01738719951',
  })
  @IsString()
  @Matches(/^[0-9]{11}$/, { message: 'Phone must be 11 digits' })
  phone: string;
}

export class VerifyOtpDto {
  @ApiProperty({
    type: String,
    example: '01738719951',
  })
  @IsString()
  @Matches(/^[0-9]{11}$/, { message: 'Phone must be 11 digits' })
  phone: string;

  @ApiProperty({
    type: String,
    example: '5497',
  })
  @IsString()
  @Length(4, 4)
  otp: string;
}
