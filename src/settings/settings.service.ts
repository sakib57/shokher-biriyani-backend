import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Settings, SettingsDocument, SiteSettings } from './settings.schema';
import { UpdateSettingsDto } from './settings.dto';
import { DEFAULT_SETTINGS } from './settings.defaults';

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(Settings.name) private settingsModel: Model<SettingsDocument>,
  ) {}

  async getSiteSettings(): Promise<SiteSettings> {
    const doc = await this.settingsModel.findOne({ key: 'site' });
    if (!doc) {
      const created = await this.settingsModel.create({
        key: 'site',
        value: DEFAULT_SETTINGS,
      });
      return created.value;
    }
    return deepMerge(DEFAULT_SETTINGS, doc.value);
  }

  async updateSiteSettings(dto: UpdateSettingsDto): Promise<SiteSettings> {
    const current = await this.getSiteSettings();
    const merged = deepMerge(current, dto.value);

    const doc = await this.settingsModel.findOneAndUpdate(
      { key: 'site' },
      { value: merged },
      { new: true, upsert: true },
    );
    if (!doc) throw new NotFoundException();
    return doc.value;
  }

  async incrementBannerClick(bannerId: string): Promise<void> {
    const doc = await this.settingsModel.findOne({ key: 'site' });
    if (!doc) return;
    const banner = (doc.value.banners ?? []).find((b) => b._id === bannerId);
    if (!banner) return;
    banner.clickCount = (banner.clickCount ?? 0) + 1;
    doc.markModified('value');
    await doc.save();
  }
}

/** Arrays are replaced wholesale; objects are deep-merged. */
function deepMerge<T>(base: T, patch: any): T {
  if (patch === undefined) return base;
  if (Array.isArray(base) || Array.isArray(patch)) return patch as T;
  if (
    typeof base !== 'object' ||
    base === null ||
    typeof patch !== 'object' ||
    patch === null
  ) {
    return patch as T;
  }
  const out: any = { ...base };
  for (const k of Object.keys(patch)) {
    out[k] = deepMerge((base as any)[k], patch[k]);
  }
  return out;
}
