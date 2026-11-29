import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import * as fs from 'fs';

const ALLOWED_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_MB = 5;

// ✅ Use writable temp directory
const uploadPath = join('/tmp', 'uploads', 'products');

// ✅ Ensure folder exists
if (!fs.existsSync(uploadPath)) {
  fs.mkdirSync(uploadPath, { recursive: true });
}

export const imageStorage = diskStorage({
  destination: uploadPath,
  filename: (_req, file, cb) => {
    const ext = extname(file.originalname).toLowerCase();
    const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, name);
  },
});

export function imageFileFilter(
  _req: any,
  file: Express.Multer.File,
  cb: (error: Error | null, accept: boolean) => void,
) {
  if (!ALLOWED_MIME.includes(file.mimetype)) {
    cb(
      new BadRequestException('Only JPG, PNG and WebP images are allowed'),
      false,
    );
    return;
  }
  cb(null, true);
}

export const multerOptions = {
  storage: imageStorage,
  fileFilter: imageFileFilter,
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
};
