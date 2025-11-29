import bcrypt from 'bcrypt';
import { randomBytes, createHash, timingSafeEqual } from 'crypto';

const SALT_ROUNDS = 12;
const RESET_TOKEN_EXPIRY_HOURS = 1;
const EMAIL_VERIFICATION_EXPIRY_HOURS = 24;
const REFRESH_TOKEN_EXPIRY_DAYS = 30;
const SESSION_EXPIRY_HOURS = 24;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_DURATION_MINUTES = 15;
const RATE_LIMIT_WINDOW_MINUTES = 15;
const MAX_ATTEMPTS_PER_WINDOW = 5;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateSecureToken(length: number = 32): string {
  return randomBytes(length).toString('hex');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function verifyTokenHash(token: string, hash: string): boolean {
  const tokenHash = hashToken(token);
  try {
    const tokenBuffer = Buffer.from(tokenHash, 'hex');
    const hashBuffer = Buffer.from(hash, 'hex');
    return timingSafeEqual(tokenBuffer, hashBuffer);
  } catch {
    return false;
  }
}

export function generateResetToken(): string {
  return generateSecureToken(32);
}

export function generateEmailVerificationToken(): string {
  return generateSecureToken(32);
}

export function generateRefreshToken(): string {
  return generateSecureToken(48);
}

export function getResetTokenExpiry(): Date {
  return new Date(Date.now() + RESET_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);
}

export function getEmailVerificationExpiry(): Date {
  return new Date(Date.now() + EMAIL_VERIFICATION_EXPIRY_HOURS * 60 * 60 * 1000);
}

export function getRefreshTokenExpiry(): Date {
  return new Date(Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
}

export function getSessionExpiry(): Date {
  return new Date(Date.now() + SESSION_EXPIRY_HOURS * 60 * 60 * 1000);
}

export function isTokenExpired(expiry: Date | null): boolean {
  if (!expiry) return true;
  return new Date() > new Date(expiry);
}

export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validatePassword(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special character' };
  }
  return { valid: true };
}

export function getPasswordStrength(password: string): {
  score: number;
  level: 'weak' | 'fair' | 'good' | 'strong';
  feedback: string[];
} {
  let score = 0;
  const feedback: string[] = [];

  if (password.length >= 8) score += 1;
  else feedback.push('Password should be at least 8 characters');

  if (password.length >= 12) score += 1;
  
  if (/[a-z]/.test(password)) score += 1;
  else feedback.push('Add lowercase letters');

  if (/[A-Z]/.test(password)) score += 1;
  else feedback.push('Add uppercase letters');

  if (/[0-9]/.test(password)) score += 1;
  else feedback.push('Add numbers');

  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 1;
  else feedback.push('Add special characters');

  if (password.length >= 16) score += 1;

  let level: 'weak' | 'fair' | 'good' | 'strong';
  if (score <= 2) level = 'weak';
  else if (score <= 4) level = 'fair';
  else if (score <= 5) level = 'good';
  else level = 'strong';

  return { score, level, feedback };
}

export interface RateLimitResult {
  allowed: boolean;
  remainingAttempts: number;
  retryAfterSeconds?: number;
  message?: string;
}

export function checkRateLimit(
  attempts: number,
  oldestAttemptTime: Date | null
): RateLimitResult {
  if (attempts >= MAX_ATTEMPTS_PER_WINDOW) {
    const windowEnd = oldestAttemptTime 
      ? new Date(oldestAttemptTime.getTime() + RATE_LIMIT_WINDOW_MINUTES * 60 * 1000)
      : new Date(Date.now() + RATE_LIMIT_WINDOW_MINUTES * 60 * 1000);
    
    const retryAfterMs = windowEnd.getTime() - Date.now();
    if (retryAfterMs > 0) {
      return {
        allowed: false,
        remainingAttempts: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        message: `Too many attempts. Please try again in ${Math.ceil(retryAfterMs / 60000)} minutes.`,
      };
    }
  }
  
  return {
    allowed: true,
    remainingAttempts: MAX_ATTEMPTS_PER_WINDOW - attempts,
  };
}

export interface AccountLockResult {
  locked: boolean;
  unlockTime?: Date;
  message?: string;
}

export function checkAccountLock(
  failedAttempts: number,
  lockedUntil: Date | null
): AccountLockResult {
  if (lockedUntil && new Date() < new Date(lockedUntil)) {
    return {
      locked: true,
      unlockTime: lockedUntil,
      message: `Account is locked. Please try again after ${lockedUntil.toLocaleTimeString()}.`,
    };
  }
  
  return { locked: false };
}

export function shouldLockAccount(failedAttempts: number): boolean {
  return failedAttempts >= MAX_FAILED_ATTEMPTS;
}

export function getLockoutExpiry(): Date {
  return new Date(Date.now() + LOCKOUT_DURATION_MINUTES * 60 * 1000);
}

export function getRateLimitWindowStart(): Date {
  return new Date(Date.now() - RATE_LIMIT_WINDOW_MINUTES * 60 * 1000);
}

export function sanitizeUserForResponse(user: any): any {
  const { passwordHash, resetToken, resetTokenHash, emailVerificationToken, ...safeUser } = user;
  return safeUser;
}

export type TeamRole = 'owner' | 'admin' | 'manager' | 'agent';

export interface RBACPermissions {
  canManageTeam: boolean;
  canManageChatbots: boolean;
  canManageKnowledgeBase: boolean;
  canManageWorkflows: boolean;
  canViewAnalytics: boolean;
  canHandleEscalations: boolean;
  canViewConversations: boolean;
}

export function getRolePermissions(role: TeamRole): RBACPermissions {
  switch (role) {
    case 'owner':
      return {
        canManageTeam: true,
        canManageChatbots: true,
        canManageKnowledgeBase: true,
        canManageWorkflows: true,
        canViewAnalytics: true,
        canHandleEscalations: true,
        canViewConversations: true,
      };
    case 'admin':
      return {
        canManageTeam: true,
        canManageChatbots: true,
        canManageKnowledgeBase: true,
        canManageWorkflows: true,
        canViewAnalytics: true,
        canHandleEscalations: true,
        canViewConversations: true,
      };
    case 'manager':
      return {
        canManageTeam: false,
        canManageChatbots: true,
        canManageKnowledgeBase: true,
        canManageWorkflows: true,
        canViewAnalytics: true,
        canHandleEscalations: true,
        canViewConversations: true,
      };
    case 'agent':
      return {
        canManageTeam: false,
        canManageChatbots: false,
        canManageKnowledgeBase: false,
        canManageWorkflows: false,
        canViewAnalytics: false,
        canHandleEscalations: true,
        canViewConversations: true,
      };
    default:
      return {
        canManageTeam: false,
        canManageChatbots: false,
        canManageKnowledgeBase: false,
        canManageWorkflows: false,
        canViewAnalytics: false,
        canHandleEscalations: false,
        canViewConversations: false,
      };
  }
}

export const AUTH_CONFIG = {
  SALT_ROUNDS,
  RESET_TOKEN_EXPIRY_HOURS,
  EMAIL_VERIFICATION_EXPIRY_HOURS,
  REFRESH_TOKEN_EXPIRY_DAYS,
  SESSION_EXPIRY_HOURS,
  MAX_FAILED_ATTEMPTS,
  LOCKOUT_DURATION_MINUTES,
  RATE_LIMIT_WINDOW_MINUTES,
  MAX_ATTEMPTS_PER_WINDOW,
};
