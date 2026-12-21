import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Load root .env if present (Docker injects env vars directly; dotenv does not override existing vars)
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEV_JWT_FALLBACK = 'komorebi_dev_jwt_secret_change_in_production_32chars_min';
const nodeEnv = process.env.NODE_ENV ?? 'development';
const rawJwtSecret = process.env.JWT_SECRET?.trim();

if (
  nodeEnv === 'production' &&
  (!rawJwtSecret || rawJwtSecret.length < 32 || rawJwtSecret === DEV_JWT_FALLBACK)
) {
  throw new Error(
    '[komorebi-api] FATAL: JWT_SECRET must be set to a strong unique secret (>= 32 chars) when NODE_ENV=production.',
  );
}

export const env = {
  NODE_ENV: nodeEnv,
  PORT: Number(process.env.PORT ?? 4000),
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  JWT_SECRET: rawJwtSecret || DEV_JWT_FALLBACK,
  WEB_ORIGIN: process.env.WEB_ORIGIN ?? 'http://localhost:5173',
  UPLOAD_DIR: path.resolve(
    __dirname,
    '../..',
    process.env.UPLOAD_DIR ?? './uploads',
  ),
  TZ: process.env.TZ ?? 'Asia/Ho_Chi_Minh',
} as const;
