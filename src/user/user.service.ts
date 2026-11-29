import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { User } from './user.schema';
import { AddressDto, UpdateProfileDto } from './user.dto';
import { paginate } from '../common/types';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  // ─── Profile ───────────────────────────────────────────────────────────────
  async getProfile(userId: string) {
    const user = await this.userModel
      .findById(userId)
      .populate('wishlist', 'name slug thumbnail price')
      .lean();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.userModel
      .findByIdAndUpdate(userId, dto, { new: true })
      .lean();
    if (!user) throw new NotFoundException();
    return user;
  }

  async updateAvatar(userId: string, filename: string) {
    return this.userModel
      .findByIdAndUpdate(
        userId,
        { avatar: `/uploads/avatars/${filename}` },
        { new: true },
      )
      .lean();
  }

  // ─── Stats ─────────────────────────────────────────────────────────────
  async getStats(userId: string) {
    const user: any = await this.userModel
      .findById(userId)
      .select('addresses')
      .lean();
    if (!user) throw new NotFoundException();
    return user.addresses;
  }

  // ─── Addresses ─────────────────────────────────────────────────────────────
  async getAddresses(userId: string) {
    const user: any = await this.userModel
      .findById(userId)
      .select('addresses')
      .lean();
    if (!user) throw new NotFoundException();
    return user.addresses;
  }

  async addAddress(userId: string, dto: AddressDto) {
    const user: any = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException();

    if (dto.isDefault) {
      user.addresses.forEach((a: any) => (a.isDefault = false));
    }
    // First address is always default
    if (user.addresses.length === 0) dto.isDefault = true;
    user.addresses.push(dto);
    await user.save();
    return user.addresses;
  }

  async updateAddress(userId: string, addressId: string, dto: AddressDto) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException();

    const idx = user.addresses.findIndex(
      (a: any) => a._id.toString() === addressId,
    );
    if (idx === -1) throw new NotFoundException('Address not found');

    if (dto.isDefault)
      user.addresses.forEach((a: any) => (a.isDefault = false));
    Object.assign(user.addresses[idx], dto);
    await user.save();
    return user.addresses;
  }

  async deleteAddress(userId: string, addressId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException();

    user.addresses = user.addresses.filter(
      (a: any) => a._id.toString() !== addressId,
    );
    await user.save();
    return { message: 'Address deleted' };
  }

  // ─── Wishlist ──────────────────────────────────────────────────────────────
  async toggleWishlist(userId: string, productId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException();

    const pid = new Types.ObjectId(productId);
    const idx = user.wishlist.findIndex((id: any) => id.equals(pid));

    if (idx > -1) {
      user.wishlist.splice(idx, 1);
      await user.save();
      return { wishlisted: false, message: 'Removed from wishlist' };
    } else {
      user.wishlist.push(pid);
      await user.save();
      return { wishlisted: true, message: 'Added to wishlist' };
    }
  }

  async getWishlist(userId: string) {
    const user: any = await this.userModel
      .findById(userId)
      .populate(
        'wishlist',
        'name slug thumbnail price originalPrice discount ratingAvg',
      )
      .lean();
    if (!user) throw new NotFoundException();
    return user.wishlist;
  }

  // ─── Admin: list all users ─────────────────────────────────────────────────
  async findAll(page = 1, limit = 20, role?: string, status?: string) {
    const filter: any = {};
    if (role) filter.role = role;
    if (status === 'active') filter.isActive = true;
    if (status === 'suspended') filter.isActive = false;

    const [users, total] = await Promise.all([
      this.userModel
        .find(filter)
        .select('-passwordHash')
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);
    return paginate(users, total, page, limit);
  }

  async setActiveStatus(userId: string, isActive: boolean) {
    const user = await this.userModel
      .findByIdAndUpdate(userId, { isActive }, { new: true })
      .lean();
    if (!user) throw new NotFoundException();
    return user;
  }
}
