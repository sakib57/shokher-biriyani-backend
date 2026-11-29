import { IsObject } from 'class-validator';

export class UpdateSettingsDto {
  @IsObject()
  value: Record<string, any>;
}
