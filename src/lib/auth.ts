import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import type { User } from './pocketbase';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
const REFRESH_TOKEN_EXPIRY = '7d'; // 7 days

// Generate JWT token
export async function generateToken(user: User): Promise<string> {
  const token = await new SignJWT({
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    firstName: user.firstName,
    lastName: user.lastName,
    department: user.department || '',
    active: user.active ?? true,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_EXPIRY)
    .sign(JWT_SECRET);

  return token;
}

// Verify JWT token
export async function verifyToken(token: string): Promise<User | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as User;
  } catch {
    return null;
  }
}

// Hash password with bcrypt
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

// Verify password with bcrypt
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Validate password policy
export function validatePasswordPolicy(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push('La contraseña debe tener al menos 8 caracteres');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('La contraseña debe tener al menos 1 mayúscula');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('La contraseña debe tener al menos 1 minúscula');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('La contraseña debe tener al menos 1 número');
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    errors.push('La contraseña debe tener al menos 1 símbolo');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// Cookie options for access token
export function getAccessCookie(token: string): string {
  return `access_token=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=900; ${process.env.NODE_ENV === 'production' ? 'Secure' : ''}`;
}

// Cookie options for refresh token
export function getRefreshCookie(token: string): string {
  return `refresh_token=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 7}; ${process.env.NODE_ENV === 'production' ? 'Secure' : ''}`;
}

// Clear auth cookies
export function getClearCookie(): string[] {
  return [
    'access_token=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
    'refresh_token=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
  ];
}
