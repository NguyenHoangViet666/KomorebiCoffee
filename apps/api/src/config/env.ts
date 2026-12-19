import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env if present (Docker injects env vars directly; dotenv does not override existing vars)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number(process.env.PORT ?? 4000),
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  JWT_SECRET:
    process.env.JWT_SECRET ?? 'komorebi_dev_jwt_secret_change_in_production_32chars_min',
  WEB_ORIGIN: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  UPLOAD_DIR: path.resolve(
    __dirname,
    '../..',
    process.env.UPLOAD_DIR ?? './uploads',
  ),
  TZ: process.env.TZ ?? 'Asia/Ho_Chi_Minh',
} as const;
