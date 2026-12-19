import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import type { User, UserRole } from '@prisma/client';
import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'komorebi_session';
const BCRYPT_COST = 10;
const JWT_EXPIRES_IN = '7d';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (
      typeof decoded === 'object' &&
      decoded !== null &&
      typeof decoded.sub === 'string' &&
      typeof decoded.role === 'string' &&
      typeof decoded.email === 'string'
    ) {
      return {
        sub: decoded.sub,
        role: decoded.role as UserRole,
        email: decoded.email,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/',
  });
}

export interface SafeUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  locale: string;
  isActive: boolean;
  savedAddress: string | null;
  createdAt: Date;
}

export function sanitizeUser(user: User): SafeUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    role: user.role,
    locale: user.locale,
    isActive: user.isActive,
    savedAddress: user.savedAddress,
    createdAt: user.createdAt,
  };
}
