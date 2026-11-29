import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { SettingsService } from './settings.service';
import { UpdateSettingsDto } from './settings.dto';
import { JwtAuthGuard, RolesGuard } from 'src/common/guards';
import { Roles } from 'src/common/decorators';
import { Role } from 'src/common/types';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  // PUBLIC
  @Get('site')
  async getSite() {
    const data = await this.settingsService.getSiteSettings();
    return { success: true, message: 'OK', data };
  }

  // PUBLIC — click tracking
  @Post('banners/:id/click')
  async trackClick(@Param('id') id: string) {
    await this.settingsService.incrementBannerClick(id);
    return { success: true, message: 'OK', data: null };
  }

  // ADMIN
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Put('site')
  async updateSite(@Body() dto: UpdateSettingsDto) {
    const data = await this.settingsService.updateSiteSettings(dto);
    return { success: true, message: 'Settings updated', data };
  }
}
