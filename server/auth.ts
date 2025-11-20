import bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';

const SALT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateResetToken(): string {
  return randomBytes(32).toString('hex');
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
  return { valid: true };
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
