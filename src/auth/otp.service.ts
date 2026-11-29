import { Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class OtpService {
  // Store OTPs in memory (use Redis in production)
  private otpStore = new Map<string, { code: string; expiresAt: Date }>();

  generateOtp(): string {
    // Generate 6-digit OTP
    return Math.floor(1000 + Math.random() * 9000).toString();
  }

  async sendOtp(phone: string): Promise<string> {
    const otp = this.generateOtp();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    // Store OTP
    this.otpStore.set(phone, { code: otp, expiresAt });

    // TODO: Integrate with SMS service (Twilio, Nexmo, etc.)
    // console.log(`OTP for ${phone}: ${otp}`);

    return otp; // In production, don't return OTP - send via SMS
  }

  async verifyOtp(phone: string, otp: string): Promise<boolean> {
    const record = this.otpStore.get(phone);

    if (!record) {
      throw new BadRequestException('OTP not found. Please request a new OTP');
    }

    if (new Date() > record.expiresAt) {
      this.otpStore.delete(phone);
      throw new BadRequestException(
        'OTP has expired. Please request a new OTP',
      );
    }

    if (record.code !== otp) {
      throw new BadRequestException('Invalid OTP');
    }

    // Clear OTP after successful verification
    this.otpStore.delete(phone);
    return true;
  }
}
