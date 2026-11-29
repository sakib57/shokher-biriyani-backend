import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard, RolesGuard } from '../common/guards';
import { UserService } from './user.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { CurrentUser, Roles } from '../common/decorators';
import { Role } from '../common/types';
import { UpdateProfileDto, AddressDto } from './user.dto';
import { multerOptions } from '../common/pipes/file-upload.helper';

@ApiTags('Users')
@ApiBearerAuth('JWT')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('user')
export class UserController {
  constructor(private readonly usersService: UserService) {}

  // ─── Profile ───────────────────────────────────────────────────────────────
  @Get('me')
  @ApiOperation({ summary: 'Get my profile' })
  getMe(@CurrentUser() user: any) {
    return this.usersService.getProfile(user._id.toString());
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update my profile' })
  updateMe(@CurrentUser() user: any, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user._id.toString(), dto);
  }

  @Post('me/avatar')
  @ApiOperation({ summary: 'Upload avatar image' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('avatar', multerOptions))
  uploadAvatar(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.usersService.updateAvatar(user._id.toString(), file.filename);
  }

  // ─── Stats ─────────────────────────────────────────────────────────────
  @Get('me/stats')
  @ApiOperation({ summary: 'Get my stats' })
  getStats(@CurrentUser() user: any) {
    return this.usersService.getStats(user._id.toString());
  }

  // ─── Addresses ─────────────────────────────────────────────────────────────
  @Get('me/addresses')
  @ApiOperation({ summary: 'Get my saved addresses' })
  getAddresses(@CurrentUser() user: any) {
    return this.usersService.getAddresses(user._id.toString());
  }

  @Post('me/addresses')
  @ApiOperation({ summary: 'Add a new address' })
  addAddress(@CurrentUser() user: any, @Body() dto: AddressDto) {
    return this.usersService.addAddress(user._id.toString(), dto);
  }

  @Patch('me/addresses/:addressId')
  @ApiOperation({ summary: 'Update an address' })
  updateAddress(
    @CurrentUser() user: any,
    @Param('addressId') addressId: string,
    @Body() dto: AddressDto,
  ) {
    return this.usersService.updateAddress(user._id.toString(), addressId, dto);
  }

  @Delete('me/addresses/:addressId')
  @ApiOperation({ summary: 'Delete an address' })
  deleteAddress(
    @CurrentUser() user: any,
    @Param('addressId') addressId: string,
  ) {
    return this.usersService.deleteAddress(user._id.toString(), addressId);
  }

  // ─── Wishlist ──────────────────────────────────────────────────────────────
  @Get('me/wishlist')
  @ApiOperation({ summary: 'Get my wishlist' })
  getWishlist(@CurrentUser() user: any) {
    return this.usersService.getWishlist(user._id.toString());
  }

  @Post('me/wishlist/:productId')
  @ApiOperation({ summary: 'Toggle product in wishlist' })
  toggleWishlist(
    @CurrentUser() user: any,
    @Param('productId') productId: string,
  ) {
    return this.usersService.toggleWishlist(user._id.toString(), productId);
  }

  // ─── Admin routes ──────────────────────────────────────────────────────────
  @Get('list')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[Admin] List all users with pagination' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({
    name: 'role',
    required: false,
    enum: ['customer', 'admin', 'vendor'],
  })
  @ApiQuery({ name: 'status', required: false, enum: ['active', 'suspended'] })
  findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 20,
    @Query('role') role?: string,
    @Query('status') status?: string,
  ) {
    return this.usersService.findAll(+page, +limit, role, status);
  }

  @Patch(':id/status')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: '[Admin] Activate or suspend a user' })
  setStatus(@Param('id') id: string, @Body('isActive') isActive: boolean) {
    return this.usersService.setActiveStatus(id, isActive);
  }
}
