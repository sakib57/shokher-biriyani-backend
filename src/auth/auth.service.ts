import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { OtpService } from './otp.service';
import { User } from '../user/user.schema';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  SendOtpDto,
  VerifyOtpDto,
} from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<User>,
    private readonly jwtService: JwtService,
    private readonly otpService: OtpService,
    private readonly config: ConfigService,
  ) {}

  // ─── Send OTP ──────────────────────────────────────────────────────────────
  async sendOtp(dto: SendOtpDto) {
    const { phone } = dto;

    // Find or lazily create the user (not verified until OTP is confirmed)
    let user = await this.userModel.findOne({ phone });

    if (!user) {
      user = await this.userModel.create({
        phone,
        name: `User_${phone.slice(-4)}`,
        email: `${phone}@temp.com`,
        role: 'customer',
        status: 'inactive',
        isPhoneVerified: false,
      });
    }

    if (user.status === 'suspended') {
      throw new UnauthorizedException('Account is suspended');
    }

    const otp = await this.otpService.sendOtp(phone);

    return {
      message: 'OTP sent successfully',
      phone,
      otp,
    };
  }

  // ─── Verify OTP and Login ──────────────────────────────────────────────────
  async verifyOtpAndLogin(dto: VerifyOtpDto) {
    const { phone, otp } = dto;

    // 1. Verify OTP (throws BadRequest on failure)
    await this.otpService.verifyOtp(phone, otp);

    // 2. Find or create user
    let user = await this.userModel.findOne({ phone });

    if (!user) {
      user = await this.userModel.create({
        phone,
        name: `User_${phone.slice(-4)}`,
        email: `${phone}@temp.com`,
        role: 'customer',
        status: 'active',
        isPhoneVerified: true,
      });
    } else {
      if (user.status === 'suspended') {
        throw new UnauthorizedException('Account is suspended');
      }
      user.isPhoneVerified = true;
      if (user.status === 'inactive') user.status = 'active';
      await user.save();
    }

    // 3. Issue tokens exactly like email login does
    return this.buildTokenResponse(user);
  }

  // ─── Resend OTP ────────────────────────────────────────────────────────────
  async resendOtp(phone: string) {
    await this.otpService.sendOtp(phone);
    return { message: 'OTP resent successfully' };
  }

  // ─── Register ──────────────────────────────────────────────────────────────
  async register(dto: RegisterDto) {
    const existing = await this.userModel.findOne({
      email: dto.email.toLowerCase(),
    });
    if (existing) throw new ConflictException('Email already registered');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.userModel.create({
      name: dto.name,
      email: dto.email.toLowerCase(),
      phone: dto.phone,
      passwordHash,
      role: 'customer',
      status: 'inactive',
      isEmailVerified: false,
    });

    return this.buildTokenResponse(user);
  }

  // ─── Login ─────────────────────────────────────────────────────────────────
  async login(dto: LoginDto) {
    const user = await this.userModel
      .findOne({ email: dto.email.toLowerCase() })
      .select('+passwordHash');

    if (!user) throw new UnauthorizedException('Invalid credentials');

    if (user.status === 'suspended') {
      throw new UnauthorizedException('Account is suspended');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    return this.buildTokenResponse(user);
  }

  // ─── Refresh token ─────────────────────────────────────────────────────────
  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      });

      const user = await this.userModel.findById(payload.sub);
      if (!user) throw new UnauthorizedException();

      if (user.status === 'suspended') {
        throw new UnauthorizedException('Account is suspended');
      }

      return this.buildTokenResponse(user);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  // ─── Change password ───────────────────────────────────────────────────────
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.userModel.findById(userId).select('+passwordHash');
    if (!user) throw new NotFoundException();

    const isMatch = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );
    if (!isMatch) {
      throw new BadRequestException('Current password is incorrect');
    }

    user.passwordHash = await bcrypt.hash(dto.newPassword, 12);
    await user.save();

    return { message: 'Password changed successfully' };
  }

  // ─── Forgot / Reset password ───────────────────────────────────────────────
  async forgotPassword(_dto: ForgotPasswordDto) {
    // TODO: generate reset token, send email
    return {
      message:
        'If your email is registered, you will receive a reset link shortly.',
    };
  }

  async resetPassword(_dto: ResetPasswordDto) {
    // TODO: verify token, update password
    return { message: 'Password reset successfully' };
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Single source of truth for the API user shape.
   * Must match the frontend's `LoginResponse.user` interface.
   */
  private serializeUser(user: User) {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      avatar: user.avatar ?? null,
      rewardPoints: user.rewardPoints ?? 0,
      rewardTier: user.rewardTier ?? 'bronze',
    };
  }

  /**
   * Single source of truth for access + refresh token issuance.
   * Used by login, register, OTP login, and refresh.
   */
  private buildTokenResponse(user: User) {
    const payload = {
      sub: user._id.toString(),
      email: user.email,
      phone: user.phone,
      role: user.role,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_SECRET'),
      expiresIn: this.config.get<string>('JWT_EXPIRES_IN', '7d') as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.config.get<string>(
        'JWT_REFRESH_EXPIRES_IN',
        '30d',
      ) as any,
    });

    return {
      accessToken,
      refreshToken,
      user: this.serializeUser(user),
    };
  }
}
