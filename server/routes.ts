import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import "./types"; // Import session type extension
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { generateChatResponse, analyzeSentiment, extractKnowledgeFromDocument, extractEntities, detectLanguage, translateText } from "./openai";
import { executeWorkflows } from "./workflowEngine";
import { sendEscalationEmail, sendEscalationStatusUpdateEmail } from "./emailService";
import { parseWhatsAppWebhook, sendWhatsAppMessage, verifyTwilioSignature } from "./whatsappService";
import { parseMessengerWebhook, sendMessengerMessage, sendMessengerTypingIndicator, verifyMessengerWebhook, verifyFacebookSignature } from "./messengerService";
import { 
  logWebhookRequest, 
  logWebhookSignature, 
  logWebhookDuplicate, 
  logWebhookProcessed, 
  logWebhookError,
  logWebhookEcho,
  getWebhookMetrics 
} from "./webhookLogger";
import {
  insertChatbotSchema,
  insertConversationFlowSchema,
  insertKnowledgeBaseArticleSchema,
  insertConversationSchema,
  insertMessageSchema,
  insertEscalationSchema,
  updateEscalationSchema,
  insertTeamSchema,
  updateTeamSchema,
  insertTeamMemberSchema,
  teamRoleSchema,
  insertTeamChatbotSchema,
  insertWorkflowTriggerSchema,
  updateWorkflowTriggerSchema,
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  insertAiSettingsSchema,
  updateAiSettingsSchema,
} from "@shared/schema";
import { getAvailableModels } from "./aiService";
import { 
  hashPassword, 
  verifyPassword, 
  generateResetToken,
  generateEmailVerificationToken,
  generateRefreshToken,
  hashToken,
  verifyTokenHash,
  getResetTokenExpiry,
  getEmailVerificationExpiry,
  getRefreshTokenExpiry,
  getRateLimitWindowStart,
  getLockoutExpiry,
  checkRateLimit,
  checkAccountLock,
  shouldLockAccount,
  sanitizeUserForResponse,
  getRolePermissions,
  AUTH_CONFIG,
} from "./auth";
import { sendEmailVerification, sendPasswordResetEmail } from "./emailService";

// Custom auth middleware (for email/password authentication)
function requireAuth(req: any, res: any, next: any) {
  if (!req.session?.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

async function requireRole(req: any, res: any, next: any, permission: keyof import('./auth').RBACPermissions) {
  // Support both custom auth (session) and Replit auth (req.user)
  const userId = req.session?.userId || req.user?.claims?.sub;
  
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const role = await storage.getUserHighestRole(userId);
    
    if (!role) {
      // User not in any team - allow access for backward compatibility
      // In a full implementation, you'd create a default team for each user
      return next();
    }

    const permissions = getRolePermissions(role);
    
    if (!permissions[permission]) {
      return res.status(403).json({ message: "Forbidden: Insufficient permissions" });
    }

    next();
  } catch (error) {
    console.error("Error checking permissions:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// Team-specific permission check (validates user belongs to the team)
async function requireTeamRole(req: any, res: any, next: any, permission: keyof import('./auth').RBACPermissions) {
  const userId = req.session?.userId || req.user?.claims?.sub;
  const teamId = req.params.teamId || req.params.id;
  
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  if (!teamId) {
    // No team context - fall back to general role check
    return requireRole(req, res, next, permission);
  }

  try {
    const role = await storage.getUserTeamRole(userId, teamId);
    
    if (!role) {
      return res.status(403).json({ message: "Forbidden: You are not a member of this team" });
    }

    const permissions = getRolePermissions(role as any);
    
    if (!permissions[permission]) {
      return res.status(403).json({ message: "Forbidden: Insufficient permissions" });
    }

    next();
  } catch (error) {
    console.error("Error checking team permissions:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

// Helper functions for specific permissions
const requireManageTeam = (req: any, res: any, next: any) => requireTeamRole(req, res, next, 'canManageTeam');
const requireManageChatbots = (req: any, res: any, next: any) => requireRole(req, res, next, 'canManageChatbots');
const requireManageKnowledgeBase = (req: any, res: any, next: any) => requireRole(req, res, next, 'canManageKnowledgeBase');
const requireManageWorkflows = (req: any, res: any, next: any) => requireRole(req, res, next, 'canManageWorkflows');
const requireViewAnalytics = (req: any, res: any, next: any) => requireRole(req, res, next, 'canViewAnalytics');
const requireHandleEscalations = (req: any, res: any, next: any) => requireRole(req, res, next, 'canHandleEscalations');

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes (supports both Replit Auth and Custom Auth)
  app.get('/api/auth/user', async (req: any, res) => {
    try {
      // Check for custom auth session first
      if (req.session?.userId) {
        const user = await storage.getUser(req.session.userId);
        return res.json(user);
      }
      
      // Fallback to Replit Auth
      if (req.user?.claims?.sub) {
        const user = await storage.getUser(req.user.claims.sub);
        return res.json(user);
      }
      
      return res.status(401).json({ message: "Unauthorized" });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Custom Auth Routes
  app.post('/api/auth/register', async (req: any, res) => {
    try {
      const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
      
      // Validate request body with Zod
      const validationResult = registerSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: validationResult.error.errors[0]?.message || "Invalid input" 
        });
      }

      const { email, password, firstName, lastName } = validationResult.data;

      // Check rate limiting for this IP
      const recentAttempts = await storage.getRecentLoginAttempts(
        email, 
        ipAddress, 
        getRateLimitWindowStart()
      );
      const rateLimitResult = checkRateLimit(recentAttempts.length, recentAttempts[0]?.attemptedAt || null);
      
      if (!rateLimitResult.allowed) {
        return res.status(429).json({
          message: rateLimitResult.message,
          retryAfter: rateLimitResult.retryAfterSeconds,
        });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        // Record failed attempt
        await storage.recordLoginAttempt({
          email,
          ipAddress,
          success: false,
        });
        
        return res.status(400).json({ 
          message: "Email already registered. Please sign in instead." 
        });
      }

      // Hash password and create user
      const passwordHash = await hashPassword(password);
      const verificationToken = generateEmailVerificationToken();
      
      const user = await storage.createUser({
        email,
        firstName,
        lastName,
        passwordHash,
        authProvider: 'custom',
        emailVerified: false,
        emailVerificationToken: verificationToken,
        emailVerificationExpiry: getEmailVerificationExpiry(),
      });

      // Send verification email
      await sendEmailVerification(email, firstName, verificationToken);

      // Record successful registration
      await storage.recordLoginAttempt({
        email,
        ipAddress,
        success: true,
      });

      res.json({ 
        message: "Registration successful. Please check your email to verify your account.",
        requiresVerification: true,
        user: sanitizeUserForResponse(user),
      });
    } catch (error) {
      console.error("Error during registration:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post('/api/auth/login', async (req: any, res) => {
    try {
      const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
      const deviceInfo = req.headers['user-agent'] || 'unknown';
      
      // Validate request body with Zod
      const validationResult = loginSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: validationResult.error.errors[0]?.message || "Invalid input" 
        });
      }

      const { email, password, rememberMe } = validationResult.data;

      // Check rate limiting
      const recentAttempts = await storage.getRecentLoginAttempts(
        email,
        ipAddress,
        getRateLimitWindowStart()
      );
      const rateLimitResult = checkRateLimit(recentAttempts.length, recentAttempts[0]?.attemptedAt || null);
      
      if (!rateLimitResult.allowed) {
        return res.status(429).json({
          message: rateLimitResult.message,
          retryAfter: rateLimitResult.retryAfterSeconds,
        });
      }

      // Find user by email
      const user = await storage.getUserByEmail(email);
      if (!user || !user.passwordHash) {
        await storage.recordLoginAttempt({ email, ipAddress, success: false });
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Check account lockout
      const lockResult = checkAccountLock(
        user.failedLoginAttempts || 0,
        user.lockedUntil
      );
      
      if (lockResult.locked) {
        return res.status(423).json({
          message: lockResult.message,
          lockedUntil: lockResult.unlockTime,
        });
      }

      // Verify password
      const isValid = await verifyPassword(password, user.passwordHash);
      if (!isValid) {
        await storage.recordLoginAttempt({ email, ipAddress, success: false });
        
        // Increment failed attempts
        const failedAttempts = await storage.incrementFailedAttempts(user.id);
        
        // Check if account should be locked
        if (shouldLockAccount(failedAttempts)) {
          await storage.lockAccount(user.id, getLockoutExpiry());
          return res.status(423).json({
            message: `Too many failed attempts. Account locked for ${AUTH_CONFIG.LOCKOUT_DURATION_MINUTES} minutes.`,
            lockedUntil: getLockoutExpiry(),
          });
        }
        
        return res.status(401).json({
          message: "Invalid email or password",
          remainingAttempts: AUTH_CONFIG.MAX_FAILED_ATTEMPTS - failedAttempts,
        });
      }

      // Check email verification
      if (!user.emailVerified) {
        return res.status(403).json({
          message: "Please verify your email address before logging in.",
          requiresVerification: true,
          email: user.email,
        });
      }

      // Successful login - reset failed attempts and update last login
      await storage.resetFailedAttempts(user.id);
      await storage.updateLastLogin(user.id, ipAddress);
      await storage.recordLoginAttempt({ email, ipAddress, success: true });

      // Create session
      req.session!.userId = user.id;
      
      // Handle "Remember Me" with refresh token
      let refreshTokenValue: string | undefined;
      if (rememberMe) {
        refreshTokenValue = generateRefreshToken();
        const tokenHash = hashToken(refreshTokenValue);
        
        await storage.createRefreshToken({
          userId: user.id,
          tokenHash,
          expiresAt: getRefreshTokenExpiry(),
          deviceInfo,
          ipAddress,
        });
        
        // Set refresh token as httpOnly cookie
        res.cookie('refreshToken', refreshTokenValue, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          maxAge: AUTH_CONFIG.REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
          path: '/api/auth',
        });
      }

      await new Promise<void>((resolve, reject) => {
        req.session!.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      res.json({
        message: "Login successful",
        user: sanitizeUserForResponse(user),
      });
    } catch (error) {
      console.error("Error during login:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post('/api/auth/logout', async (req: any, res) => {
    try {
      // Revoke refresh token if present
      const refreshToken = req.cookies?.refreshToken;
      if (refreshToken) {
        const tokenHash = hashToken(refreshToken);
        const storedToken = await storage.getRefreshTokenByHash(tokenHash);
        if (storedToken) {
          await storage.revokeRefreshToken(storedToken.id);
        }
        
        // Clear the refresh token cookie
        res.clearCookie('refreshToken', {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/api/auth',
        });
      }

      // Destroy session
      req.session?.destroy((err: any) => {
        if (err) {
          console.error("Error during logout:", err);
          return res.status(500).json({ message: "Logout failed" });
        }
        res.json({ message: "Logout successful" });
      });
    } catch (error) {
      console.error("Error during logout:", error);
      res.status(500).json({ message: "Logout failed" });
    }
  });

  // Email verification endpoints
  app.post('/api/auth/verify-email', async (req, res) => {
    try {
      const validationResult = verifyEmailSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({
          message: validationResult.error.errors[0]?.message || "Invalid input",
        });
      }

      const { token } = validationResult.data;

      // Find user by verification token
      const user = await storage.getUserByVerificationToken(token);
      if (!user) {
        return res.status(400).json({
          message: "Invalid or expired verification token",
        });
      }

      // Verify the email
      await storage.verifyUserEmail(user.id);

      res.json({
        message: "Email verified successfully. You can now log in.",
        verified: true,
      });
    } catch (error) {
      console.error("Error verifying email:", error);
      res.status(500).json({ message: "Email verification failed" });
    }
  });

  app.post('/api/auth/resend-verification', async (req, res) => {
    try {
      const validationResult = resendVerificationSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({
          message: validationResult.error.errors[0]?.message || "Invalid input",
        });
      }

      const { email } = validationResult.data;

      const user = await storage.getUserByEmail(email);
      
      // Always return success to prevent email enumeration
      if (user && !user.emailVerified) {
        const verificationToken = generateEmailVerificationToken();
        await storage.setEmailVerificationToken(
          user.id,
          verificationToken,
          getEmailVerificationExpiry()
        );
        await sendEmailVerification(email, user.firstName || '', verificationToken);
      }

      res.json({
        message: "If your email is registered, a verification link has been sent.",
      });
    } catch (error) {
      console.error("Error resending verification:", error);
      res.status(500).json({ message: "Failed to resend verification email" });
    }
  });

  // Refresh token endpoint
  app.post('/api/auth/refresh', async (req: any, res) => {
    try {
      const refreshToken = req.cookies?.refreshToken;
      
      if (!refreshToken) {
        return res.status(401).json({ message: "No refresh token provided" });
      }

      const tokenHash = hashToken(refreshToken);
      const storedToken = await storage.getRefreshTokenByHash(tokenHash);

      if (!storedToken) {
        return res.status(401).json({ message: "Invalid or expired refresh token" });
      }

      // Get user
      const user = await storage.getUser(storedToken.userId);
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      // Revoke old token and create new one (token rotation)
      await storage.revokeRefreshToken(storedToken.id);
      
      const newRefreshToken = generateRefreshToken();
      const newTokenHash = hashToken(newRefreshToken);
      
      await storage.createRefreshToken({
        userId: user.id,
        tokenHash: newTokenHash,
        expiresAt: getRefreshTokenExpiry(),
        deviceInfo: storedToken.deviceInfo,
        ipAddress: req.ip || req.connection?.remoteAddress || 'unknown',
      });

      // Set new refresh token cookie
      res.cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: AUTH_CONFIG.REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000,
        path: '/api/auth',
      });

      // Create new session
      req.session!.userId = user.id;
      await new Promise<void>((resolve, reject) => {
        req.session!.save((err) => {
          if (err) reject(err);
          else resolve();
        });
      });

      res.json({
        message: "Session refreshed",
        user: sanitizeUserForResponse(user),
      });
    } catch (error) {
      console.error("Error refreshing session:", error);
      res.status(500).json({ message: "Session refresh failed" });
    }
  });

  // Revoke all sessions endpoint
  app.post('/api/auth/revoke-all-sessions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      
      // Revoke all refresh tokens for the user
      await storage.revokeAllUserRefreshTokens(userId);
      
      // Clear current refresh token cookie
      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/auth',
      });

      res.json({ message: "All sessions revoked successfully" });
    } catch (error) {
      console.error("Error revoking sessions:", error);
      res.status(500).json({ message: "Failed to revoke sessions" });
    }
  });

  app.post('/api/auth/forgot-password', async (req: any, res) => {
    try {
      const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
      
      // Validate request body with Zod
      const validationResult = forgotPasswordSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: validationResult.error.errors[0]?.message || "Invalid input" 
        });
      }

      const { email } = validationResult.data;

      // Check rate limiting
      const recentAttempts = await storage.getRecentLoginAttempts(
        email,
        ipAddress,
        getRateLimitWindowStart()
      );
      const rateLimitResult = checkRateLimit(recentAttempts.length, recentAttempts[0]?.attemptedAt || null);
      
      if (!rateLimitResult.allowed) {
        return res.status(429).json({
          message: rateLimitResult.message,
          retryAfter: rateLimitResult.retryAfterSeconds,
        });
      }

      // Find user
      const user = await storage.getUserByEmail(email);
      
      // Always return success message to prevent email enumeration
      // Only generate token if user exists and uses custom auth
      if (user && user.authProvider === 'custom' && user.passwordHash) {
        // Generate reset token
        const resetToken = generateResetToken();
        const resetTokenHash = hashToken(resetToken);
        const expiresAt = getResetTokenExpiry();

        // Save token hash to database (more secure)
        await storage.setResetToken(user.id, resetToken, resetTokenHash, expiresAt);

        // Send password reset email
        await sendPasswordResetEmail(email, user.firstName || '', resetToken);
      }
      
      // Record attempt
      await storage.recordLoginAttempt({
        email,
        ipAddress,
        success: true, // Not tracking success/failure for password reset
      });
      
      // Always return same message regardless of whether email exists
      res.json({ message: "If the email exists, a password reset link has been sent" });
    } catch (error) {
      console.error("Error during forgot password:", error);
      res.status(500).json({ message: "Password reset request failed" });
    }
  });

  app.post('/api/auth/reset-password', async (req: any, res) => {
    try {
      const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
      
      // Validate request body with Zod
      const validationResult = resetPasswordSchema.safeParse(req.body);
      if (!validationResult.success) {
        return res.status(400).json({ 
          message: validationResult.error.errors[0]?.message || "Invalid input" 
        });
      }

      const { token, newPassword } = validationResult.data;

      // Find user by reset token (automatically checks expiry in storage method)
      const user = await storage.getUserByResetToken(token);
      if (!user) {
        // Record failed attempt
        await storage.recordLoginAttempt({
          email: 'unknown',
          ipAddress,
          success: false,
        });
        return res.status(400).json({ message: "Invalid or expired reset token" });
      }

      // Hash new password
      const passwordHash = await hashPassword(newPassword);

      // Update password and clear reset token
      await storage.updateUserPassword(user.id, passwordHash);
      await storage.clearResetToken(user.id);
      
      // Revoke all refresh tokens for security (force re-login on all devices)
      await storage.revokeAllUserRefreshTokens(user.id);

      res.json({ message: "Password reset successful. Please log in with your new password." });
    } catch (error) {
      console.error("Error during password reset:", error);
      res.status(500).json({ message: "Password reset failed" });
    }
  });

  // Chatbot routes
  app.get('/api/chatbots', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const chatbots = await storage.getUserChatbots(userId);
      res.json(chatbots);
    } catch (error) {
      console.error("Error fetching chatbots:", error);
      res.status(500).json({ message: "Failed to fetch chatbots" });
    }
  });

  app.post('/api/chatbots', isAuthenticated, requireManageChatbots, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const chatbotData = insertChatbotSchema.parse({ ...req.body, userId });
      const chatbot = await storage.createChatbot(chatbotData);
      res.json(chatbot);
    } catch (error) {
      console.error("Error creating chatbot:", error);
      res.status(500).json({ message: "Failed to create chatbot" });
    }
  });

  app.get('/api/chatbots/:id', isAuthenticated, async (req: any, res) => {
    try {
      const chatbot = await storage.getChatbot(req.params.id);
      if (!chatbot) {
        return res.status(404).json({ message: "Chatbot not found" });
      }
      res.json(chatbot);
    } catch (error) {
      console.error("Error fetching chatbot:", error);
      res.status(500).json({ message: "Failed to fetch chatbot" });
    }
  });

  app.put('/api/chatbots/:id', isAuthenticated, requireManageChatbots, async (req: any, res) => {
    try {
      const updates = req.body;
      const chatbot = await storage.updateChatbot(req.params.id, updates);
      res.json(chatbot);
    } catch (error) {
      console.error("Error updating chatbot:", error);
      res.status(500).json({ message: "Failed to update chatbot" });
    }
  });

  app.delete('/api/chatbots/:id', isAuthenticated, requireManageChatbots, async (req: any, res) => {
    try {
      await storage.deleteChatbot(req.params.id);
      res.json({ message: "Chatbot deleted" });
    } catch (error) {
      console.error("Error deleting chatbot:", error);
      res.status(500).json({ message: "Failed to delete chatbot" });
    }
  });

  // Conversation flow routes
  app.get('/api/chatbots/:id/flows', isAuthenticated, async (req: any, res) => {
    try {
      const flows = await storage.getChatbotFlows(req.params.id);
      res.json(flows);
    } catch (error) {
      console.error("Error fetching flows:", error);
      res.status(500).json({ message: "Failed to fetch flows" });
    }
  });

  app.post('/api/conversation-flows', isAuthenticated, async (req: any, res) => {
    try {
      const flowData = insertConversationFlowSchema.parse(req.body);
      const flow = await storage.createConversationFlow(flowData);
      res.json(flow);
    } catch (error) {
      console.error("Error creating flow:", error);
      res.status(500).json({ message: "Failed to create flow" });
    }
  });

  // Knowledge base routes
  app.get('/api/knowledge-base', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const articles = await storage.getUserKnowledgeBaseArticles(userId);
      res.json(articles);
    } catch (error) {
      console.error("Error fetching knowledge base:", error);
      res.status(500).json({ message: "Failed to fetch knowledge base" });
    }
  });

  app.post('/api/knowledge-base', isAuthenticated, requireManageKnowledgeBase, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const articleData = insertKnowledgeBaseArticleSchema.parse({ ...req.body, userId });
      const article = await storage.createKnowledgeBaseArticle(articleData);
      res.json(article);
    } catch (error) {
      console.error("Error creating article:", error);
      res.status(500).json({ message: "Failed to create article" });
    }
  });

  app.post('/api/knowledge-base/extract', isAuthenticated, async (req: any, res) => {
    try {
      const { content } = req.body;
      const extracted = await extractKnowledgeFromDocument(content);
      res.json(extracted);
    } catch (error) {
      console.error("Error extracting knowledge:", error);
      res.status(500).json({ message: "Failed to extract knowledge" });
    }
  });

  // Conversation routes
  app.get('/api/conversations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const conversations = await storage.getUserConversations(userId);
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get('/api/conversations/:id/messages', isAuthenticated, async (req: any, res) => {
    try {
      const messages = await storage.getConversationMessages(req.params.id);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ message: "Failed to fetch messages" });
    }
  });

  // Escalation routes
  app.get('/api/escalations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const escalations = await storage.getUserEscalations(userId);
      res.json(escalations);
    } catch (error) {
      console.error("Error fetching escalations:", error);
      res.status(500).json({ message: "Failed to fetch escalations" });
    }
  });

  app.post('/api/escalations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const user = await storage.getUser(userId);
      const escalationData = insertEscalationSchema.parse({ ...req.body, userId });
      const escalation = await storage.createEscalation(escalationData);
      
      const conversation = await storage.getConversation(escalation.conversationId);
      if (conversation) {
        const chatbot = await storage.getChatbot(conversation.chatbotId);
        if (chatbot && user?.email) {
          await sendEscalationEmail(escalation, conversation, chatbot, user.email);
        }
      }
      
      res.json(escalation);
    } catch (error) {
      console.error("Error creating escalation:", error);
      res.status(500).json({ message: "Failed to create escalation" });
    }
  });

  app.put('/api/escalations/:id', isAuthenticated, requireHandleEscalations, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const user = await storage.getUser(userId);
      
      const previousEscalation = await storage.getUserEscalations(userId).then(
        escalations => escalations.find(e => e.id === req.params.id)
      );
      const previousStatus = previousEscalation?.status || 'pending';
      
      const updates = updateEscalationSchema.parse(req.body);
      const escalation = await storage.updateEscalation(req.params.id, updates, userId);
      if (!escalation) {
        return res.status(404).json({ message: "Escalation not found or not authorized" });
      }
      
      if (updates.status && updates.status !== previousStatus) {
        const conversation = await storage.getConversation(escalation.conversationId);
        if (conversation) {
          const chatbot = await storage.getChatbot(conversation.chatbotId);
          if (chatbot && user?.email) {
            await sendEscalationStatusUpdateEmail(escalation, conversation, chatbot, user.email, previousStatus);
          }
        }
      }
      
      res.json(escalation);
    } catch (error) {
      console.error("Error updating escalation:", error);
      res.status(500).json({ message: "Failed to update escalation" });
    }
  });

  // Analytics routes
  app.get('/api/chatbots/:id/stats', isAuthenticated, async (req: any, res) => {
    try {
      const stats = await storage.getChatbotStats(req.params.id);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get('/api/analytics/teams/:teamId/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const userRole = await storage.getUserTeamRole(userId, req.params.teamId);
      if (!userRole) {
        return res.status(403).json({ message: "Not a team member" });
      }

      const stats = await storage.getTeamStats(req.params.teamId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching team stats:", error);
      res.status(500).json({ message: "Failed to fetch team stats" });
    }
  });

  app.get('/api/analytics/webhook-metrics', isAuthenticated, async (req: any, res) => {
    try {
      const source = req.query.source as 'whatsapp' | 'messenger' | undefined;
      const metrics = getWebhookMetrics(source);
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching webhook metrics:", error);
      res.status(500).json({ message: "Failed to fetch webhook metrics" });
    }
  });

  // Public chat widget API (no auth required)
  app.post('/api/chat/:chatbotId', async (req, res) => {
    try {
      const { message, conversationId } = req.body;
      const chatbotId = req.params.chatbotId;

      // Validate input
      if (!message || typeof message !== 'string' || message.trim().length === 0) {
        return res.status(400).json({ message: "Message is required" });
      }
      
      // Get chatbot configuration
      const chatbot = await storage.getChatbot(chatbotId);
      if (!chatbot || !chatbot.isActive) {
        return res.status(404).json({ message: "Chatbot not found or inactive" });
      }

      // Get or create conversation
      let conversation;
      if (conversationId) {
        conversation = await storage.getConversation(conversationId);
      } else {
        conversation = await storage.createConversation({
          chatbotId,
          customerName: req.body.customerName || 'Anonymous',
          customerEmail: req.body.customerEmail,
        });
      }

      if (!conversation) {
        return res.status(400).json({ message: "Invalid conversation" });
      }

      // Detect language and translate if needed
      const detectedLang = await detectLanguage(message);
      let translatedMessage = message;
      let originalMessage = null;
      
      if (chatbot.autoTranslate && detectedLang !== chatbot.defaultLanguage) {
        translatedMessage = await translateText(message, detectedLang, chatbot.defaultLanguage);
        originalMessage = message;
      }
      
      // Update conversation language if this is the first message
      const existingMessages = await storage.getConversationMessages(conversation.id);
      if (existingMessages.length === 0) {
        await storage.updateConversation(conversation.id, { 
          detectedLanguage: detectedLang 
        });
      }

      // Analyze sentiment and extract entities from translated message
      const [sentimentAnalysis, entities] = await Promise.all([
        analyzeSentiment(translatedMessage),
        extractEntities(translatedMessage),
      ]);
      
      // Save customer message with sentiment and language info
      const savedMessage = await storage.createMessage({
        conversationId: conversation.id,
        sender: 'customer',
        content: translatedMessage,
        originalContent: originalMessage,
        detectedLanguage: detectedLang,
        sentiment: sentimentAnalysis.rating,
        sentimentConfidence: Math.round(sentimentAnalysis.confidence * 100),
      });

      // Store extracted entities
      const allEntities = [
        ...entities.names.map(val => ({ type: 'name', value: val })),
        ...entities.emails.map(val => ({ type: 'email', value: val })),
        ...entities.phoneNumbers.map(val => ({ type: 'phone', value: val })),
        ...entities.productIds.map(val => ({ type: 'product', value: val })),
        ...entities.orderNumbers.map(val => ({ type: 'order', value: val })),
        ...entities.organizations.map(val => ({ type: 'organization', value: val })),
      ];

      for (const entity of allEntities) {
        await storage.createExtractedEntity({
          conversationId: conversation.id,
          messageId: savedMessage.id,
          entityType: entity.type,
          entityValue: entity.value,
        });
      }

      // Get conversation history (last 5 messages for context)
      const messages = await storage.getConversationMessages(conversation.id);
      const context = messages.slice(-5).map(msg => ({
        role: (msg.sender === 'customer' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: msg.content,
      }));

      // Get knowledge base
      const userId = chatbot.userId;
      const knowledgeBase = await storage.getUserKnowledgeBaseArticles(userId);
      const knowledgeBaseContent = knowledgeBase
        .filter(article => article.status === 'active')
        .map(article => `${article.title}: ${article.content}`);

      // Generate AI response
      const personality = {
        tone: chatbot.personality || 'helpful and friendly',
        style: 'professional',
        helpfulness: 'very helpful',
        formality: 'moderately formal',
      };

      const aiResponse = await generateChatResponse(
        translatedMessage,
        context,
        knowledgeBaseContent,
        personality
      );

      // Translate bot response back to customer's language if needed
      let botResponseText = aiResponse.response;
      let botOriginalText = null;
      
      if (chatbot.autoTranslate && detectedLang !== chatbot.defaultLanguage) {
        botOriginalText = aiResponse.response;
        botResponseText = await translateText(aiResponse.response, chatbot.defaultLanguage, detectedLang);
      }

      // Save bot response
      await storage.createMessage({
        conversationId: conversation.id,
        sender: 'bot',
        content: botResponseText,
        originalContent: botOriginalText,
        detectedLanguage: detectedLang,
      });

      // Execute workflows based on message and sentiment
      await executeWorkflows({
        conversationId: conversation.id,
        message: savedMessage,
        conversation,
        sentiment: sentimentAnalysis.rating,
        sentimentConfidence: sentimentAnalysis.confidence,
        entities,
      }, chatbot.userId);

      // Check if escalation is needed (with deduplication)
      if (aiResponse.needsEscalation || aiResponse.confidence < 0.3) {
        const existingEscalations = await storage.getUserEscalations(chatbot.userId);
        const hasOpenEscalation = existingEscalations.some(
          esc => esc.conversationId === conversation.id && esc.status !== 'resolved'
        );
        
        if (!hasOpenEscalation) {
          const escalation = await storage.createEscalation({
            conversationId: conversation.id,
            userId: chatbot.userId,
            title: `Low confidence response - ${message.substring(0, 50)}...`,
            description: `Customer message: ${message}\nBot confidence: ${aiResponse.confidence}`,
            priority: 'medium',
          });
          
          const user = await storage.getUser(chatbot.userId);
          if (user?.email) {
            await sendEscalationEmail(escalation, conversation, chatbot, user.email);
          }
        }

        // Update conversation status
        await storage.updateConversation(conversation.id, { status: 'escalated' });
      }

      res.json({
        response: botResponseText,
        conversationId: conversation.id,
        needsEscalation: aiResponse.needsEscalation,
        confidence: aiResponse.confidence,
        detectedLanguage: detectedLang,
      });
    } catch (error) {
      console.error("Chat error:", error);
      res.status(500).json({ message: "Chat service error" });
    }
  });

  // WhatsApp webhook (no auth required - validated by Twilio)
  app.post('/api/whatsapp/webhook/:chatbotId', async (req, res) => {
    const startTime = Date.now();
    let messageId = 'unknown';
    
    try {
      const chatbotId = req.params.chatbotId;
      
      // Verify Twilio signature (required for security)
      const twilioSignature = req.headers['x-twilio-signature'] as string;
      if (!twilioSignature) {
        logWebhookSignature('whatsapp', false);
        return res.status(403).send('Missing signature');
      }
      
      const protocol = req.protocol;
      const host = req.get('host');
      const url = `${protocol}://${host}${req.originalUrl}`;
      
      const isValid = verifyTwilioSignature(twilioSignature, url, req.body);
      if (!isValid) {
        logWebhookSignature('whatsapp', false);
        return res.status(403).send('Invalid signature');
      }
      
      const webhookData = parseWhatsAppWebhook(req.body);
      
      if (!webhookData) {
        logWebhookError('whatsapp', messageId, 'Invalid webhook data', 'parsing');
        return res.status(400).send('Invalid webhook data');
      }

      messageId = webhookData.MessageSid;
      logWebhookSignature('whatsapp', true, messageId);
      logWebhookRequest('whatsapp', chatbotId, messageId, 'Received');

      // Atomically claim message processing (idempotency)
      const claimed = await storage.claimMessageProcessing(messageId, chatbotId, 'whatsapp');
      if (!claimed) {
        logWebhookDuplicate('whatsapp', messageId);
        return res.status(200).send('OK');
      }

      const chatbot = await storage.getChatbot(chatbotId);
      if (!chatbot || !chatbot.isActive) {
        return res.status(404).send('Chatbot not found or inactive');
      }

      const customerPhone = webhookData.From;
      const message = webhookData.Body;

      let conversation = await storage.getConversationByPhone(chatbotId, customerPhone);
      
      if (!conversation) {
        conversation = await storage.createConversation({
          chatbotId,
          customerName: customerPhone,
          customerEmail: null,
        });
      }

      const detectedLang = await detectLanguage(message);
      let translatedMessage = message;
      let originalMessage = null;
      
      if (chatbot.autoTranslate && detectedLang !== chatbot.defaultLanguage) {
        translatedMessage = await translateText(message, detectedLang, chatbot.defaultLanguage);
        originalMessage = message;
      }

      const [sentimentAnalysis, entities] = await Promise.all([
        analyzeSentiment(translatedMessage),
        extractEntities(translatedMessage),
      ]);
      
      const savedMessage = await storage.createMessage({
        conversationId: conversation.id,
        sender: 'customer',
        content: translatedMessage,
        originalContent: originalMessage,
        detectedLanguage: detectedLang,
        sentiment: sentimentAnalysis.rating,
        sentimentConfidence: Math.round(sentimentAnalysis.confidence * 100),
      });

      const allEntities = [
        ...entities.names.map(val => ({ type: 'name', value: val })),
        ...entities.emails.map(val => ({ type: 'email', value: val })),
        ...entities.phoneNumbers.map(val => ({ type: 'phone', value: val })),
        ...entities.productIds.map(val => ({ type: 'product', value: val })),
        ...entities.orderNumbers.map(val => ({ type: 'order', value: val })),
        ...entities.organizations.map(val => ({ type: 'organization', value: val })),
      ];

      for (const entity of allEntities) {
        await storage.createExtractedEntity({
          conversationId: conversation.id,
          messageId: savedMessage.id,
          entityType: entity.type,
          entityValue: entity.value,
        });
      }

      const messages = await storage.getConversationMessages(conversation.id);
      const context = messages.slice(-5).map(msg => ({
        role: (msg.sender === 'customer' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: msg.content,
      }));

      const knowledgeBase = await storage.getUserKnowledgeBaseArticles(chatbot.userId);
      const knowledgeBaseContent = knowledgeBase
        .filter(article => article.status === 'active')
        .map(article => `${article.title}: ${article.content}`);

      const personality = {
        tone: chatbot.personality || 'helpful and friendly',
        style: 'professional',
        helpfulness: 'very helpful',
        formality: 'moderately formal',
      };

      const aiResponse = await generateChatResponse(
        translatedMessage,
        context,
        knowledgeBaseContent,
        personality
      );

      let botResponseText = aiResponse.response;
      let botOriginalText = null;
      
      if (chatbot.autoTranslate && detectedLang !== chatbot.defaultLanguage) {
        botOriginalText = aiResponse.response;
        botResponseText = await translateText(aiResponse.response, chatbot.defaultLanguage, detectedLang);
      }

      await storage.createMessage({
        conversationId: conversation.id,
        sender: 'bot',
        content: botResponseText,
        originalContent: botOriginalText,
        detectedLanguage: detectedLang,
      });

      await sendWhatsAppMessage(customerPhone, botResponseText);

      await executeWorkflows({
        conversationId: conversation.id,
        message: savedMessage,
        conversation,
        sentiment: sentimentAnalysis.rating,
        sentimentConfidence: sentimentAnalysis.confidence,
        entities,
      }, chatbot.userId);

      if (aiResponse.needsEscalation || aiResponse.confidence < 0.3) {
        const existingEscalations = await storage.getUserEscalations(chatbot.userId);
        const hasOpenEscalation = existingEscalations.some(
          esc => esc.conversationId === conversation.id && esc.status !== 'resolved'
        );
        
        if (!hasOpenEscalation) {
          const escalation = await storage.createEscalation({
            conversationId: conversation.id,
            userId: chatbot.userId,
            title: `WhatsApp: Low confidence - ${message.substring(0, 50)}...`,
            description: `WhatsApp customer (${customerPhone}): ${message}\nBot confidence: ${aiResponse.confidence}`,
            priority: 'medium',
          });
          
          const user = await storage.getUser(chatbot.userId);
          if (user?.email) {
            await sendEscalationEmail(escalation, conversation, chatbot, user.email);
          }
        }
        
        await storage.updateConversation(conversation.id, { status: 'escalated' });
      }

      const duration = Date.now() - startTime;
      logWebhookProcessed('whatsapp', messageId, duration);
      res.status(200).send('OK');
    } catch (error) {
      logWebhookError('whatsapp', messageId, error, 'processing');
      res.status(500).send('Internal server error');
    }
  });

  // Facebook Messenger webhook verification (GET)
  app.get('/api/messenger/webhook', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    const verifiedChallenge = verifyMessengerWebhook(
      mode as string,
      token as string,
      challenge as string
    );

    if (verifiedChallenge) {
      logWebhookSignature('messenger', true);
      res.status(200).send(verifiedChallenge);
    } else {
      logWebhookSignature('messenger', false);
      res.sendStatus(403);
    }
  });

  // Facebook Messenger webhook (POST)
  app.post('/api/messenger/webhook/:chatbotId', async (req, res) => {
    let messageId = 'unknown';
    
    try {
      const chatbotId = req.params.chatbotId;
      
      // Verify Facebook signature (required for security)
      const facebookSignature = req.headers['x-hub-signature-256'] as string;
      if (!facebookSignature) {
        logWebhookError('messenger', messageId, 'Missing signature', 'signature_verification');
        return res.status(403).send('Missing signature');
      }
      
      const rawBody = (req as any).rawBody;
      if (!rawBody) {
        logWebhookError('messenger', messageId, 'Raw body not available', 'raw_body');
        return res.status(500).send('Internal error');
      }
      
      const isValid = verifyFacebookSignature(facebookSignature, rawBody);
      if (!isValid) {
        logWebhookSignature('messenger', false);
        return res.status(403).send('Invalid signature');
      }
      
      logWebhookSignature('messenger', true);
      
      const webhookMessages = parseMessengerWebhook(req.body);
      
      if (webhookMessages.length === 0) {
        return res.status(200).send('OK');
      }

      res.status(200).send('OK');

      const chatbot = await storage.getChatbot(chatbotId);
      if (!chatbot || !chatbot.isActive) {
        logWebhookError('messenger', messageId, 'Chatbot not found or inactive', 'chatbot_lookup');
        return;
      }

      for (const webhookMsg of webhookMessages) {
        messageId = webhookMsg.messageId;
        const msgStartTime = Date.now();
        
        logWebhookRequest('messenger', chatbotId, messageId, 'Received');
        
        // Atomically claim message processing (idempotency)
        const claimed = await storage.claimMessageProcessing(messageId, chatbotId, 'messenger');
        if (!claimed) {
          logWebhookDuplicate('messenger', messageId);
          continue;
        }
        
        try {
          const senderId = webhookMsg.senderId;
          const message = webhookMsg.text;

          let conversation = await storage.getConversationByPhone(chatbotId, senderId);
          
          if (!conversation) {
            conversation = await storage.createConversation({
              chatbotId,
              customerName: senderId,
              customerEmail: null,
            });
          }

          await sendMessengerTypingIndicator(senderId, 'typing_on');

          const detectedLang = await detectLanguage(message);
          let translatedMessage = message;
          let originalMessage = null;
          
          if (chatbot.autoTranslate && detectedLang !== chatbot.defaultLanguage) {
            translatedMessage = await translateText(message, detectedLang, chatbot.defaultLanguage);
            originalMessage = message;
          }

          const [sentimentAnalysis, entities] = await Promise.all([
            analyzeSentiment(translatedMessage),
            extractEntities(translatedMessage),
          ]);
          
          const savedMessage = await storage.createMessage({
            conversationId: conversation.id,
            sender: 'customer',
            content: translatedMessage,
            originalContent: originalMessage,
            detectedLanguage: detectedLang,
            sentiment: sentimentAnalysis.rating,
            sentimentConfidence: Math.round(sentimentAnalysis.confidence * 100),
          });

          const allEntities = [
            ...entities.names.map(val => ({ type: 'name', value: val })),
            ...entities.emails.map(val => ({ type: 'email', value: val })),
            ...entities.phoneNumbers.map(val => ({ type: 'phone', value: val })),
            ...entities.productIds.map(val => ({ type: 'product', value: val })),
            ...entities.orderNumbers.map(val => ({ type: 'order', value: val })),
            ...entities.organizations.map(val => ({ type: 'organization', value: val })),
          ];

          for (const entity of allEntities) {
            await storage.createExtractedEntity({
              conversationId: conversation.id,
              messageId: savedMessage.id,
              entityType: entity.type,
              entityValue: entity.value,
            });
          }

          const messages = await storage.getConversationMessages(conversation.id);
          const context = messages.slice(-5).map(msg => ({
            role: (msg.sender === 'customer' ? 'user' : 'assistant') as 'user' | 'assistant',
            content: msg.content,
          }));

          const knowledgeBase = await storage.getUserKnowledgeBaseArticles(chatbot.userId);
          const knowledgeBaseContent = knowledgeBase
            .filter(article => article.status === 'active')
            .map(article => `${article.title}: ${article.content}`);

          const personality = {
            tone: chatbot.personality || 'helpful and friendly',
            style: 'professional',
            helpfulness: 'very helpful',
            formality: 'moderately formal',
          };

          const aiResponse = await generateChatResponse(
            translatedMessage,
            context,
            knowledgeBaseContent,
            personality
          );

          let botResponseText = aiResponse.response;
          let botOriginalText = null;
          
          if (chatbot.autoTranslate && detectedLang !== chatbot.defaultLanguage) {
            botOriginalText = aiResponse.response;
            botResponseText = await translateText(aiResponse.response, chatbot.defaultLanguage, detectedLang);
          }

          await storage.createMessage({
            conversationId: conversation.id,
            sender: 'bot',
            content: botResponseText,
            originalContent: botOriginalText,
            detectedLanguage: detectedLang,
          });

          await sendMessengerTypingIndicator(senderId, 'typing_off');
          await sendMessengerMessage(senderId, botResponseText);

          await executeWorkflows({
            conversationId: conversation.id,
            message: savedMessage,
            conversation,
            sentiment: sentimentAnalysis.rating,
            sentimentConfidence: sentimentAnalysis.confidence,
            entities,
          }, chatbot.userId);

          if (aiResponse.needsEscalation || aiResponse.confidence < 0.3) {
            const existingEscalations = await storage.getUserEscalations(chatbot.userId);
            const hasOpenEscalation = existingEscalations.some(
              esc => esc.conversationId === conversation.id && esc.status !== 'resolved'
            );
            
            if (!hasOpenEscalation) {
              const escalation = await storage.createEscalation({
                conversationId: conversation.id,
                userId: chatbot.userId,
                title: `Messenger: Low confidence - ${message.substring(0, 50)}...`,
                description: `Messenger customer (${senderId}): ${message}\nBot confidence: ${aiResponse.confidence}`,
                priority: 'medium',
              });
              
              const user = await storage.getUser(chatbot.userId);
              if (user?.email) {
                await sendEscalationEmail(escalation, conversation, chatbot, user.email);
              }
            }
            
            await storage.updateConversation(conversation.id, { status: 'escalated' });
          }
          
          const msgDuration = Date.now() - msgStartTime;
          logWebhookProcessed('messenger', messageId, msgDuration);
        } catch (msgError) {
          logWebhookError('messenger', messageId, msgError, 'message_processing');
        }
      }
    } catch (error) {
      logWebhookError('messenger', messageId, error, 'webhook_handler');
    }
  });

  // Workflow trigger routes
  app.get('/api/workflows', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const workflows = await storage.getUserWorkflowTriggers(userId);
      res.json(workflows);
    } catch (error) {
      console.error("Error fetching workflows:", error);
      res.status(500).json({ message: "Failed to fetch workflows" });
    }
  });

  app.post('/api/workflows', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const workflowData = insertWorkflowTriggerSchema.parse({ ...req.body, userId });
      const workflow = await storage.createWorkflowTrigger(workflowData);
      res.json(workflow);
    } catch (error) {
      console.error("Error creating workflow:", error);
      res.status(500).json({ message: "Failed to create workflow" });
    }
  });

  app.get('/api/workflows/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const workflow = await storage.getWorkflowTrigger(req.params.id);
      if (!workflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }
      if (workflow.userId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }
      res.json(workflow);
    } catch (error) {
      console.error("Error fetching workflow:", error);
      res.status(500).json({ message: "Failed to fetch workflow" });
    }
  });

  app.put('/api/workflows/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const workflow = await storage.getWorkflowTrigger(req.params.id);
      if (!workflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }
      if (workflow.userId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }

      const updates = updateWorkflowTriggerSchema.parse(req.body);
      const updated = await storage.updateWorkflowTrigger(req.params.id, updates);
      res.json(updated);
    } catch (error) {
      console.error("Error updating workflow:", error);
      res.status(500).json({ message: "Failed to update workflow" });
    }
  });

  app.delete('/api/workflows/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const workflow = await storage.getWorkflowTrigger(req.params.id);
      if (!workflow) {
        return res.status(404).json({ message: "Workflow not found" });
      }
      if (workflow.userId !== userId) {
        return res.status(403).json({ message: "Not authorized" });
      }

      await storage.deleteWorkflowTrigger(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting workflow:", error);
      res.status(500).json({ message: "Failed to delete workflow" });
    }
  });

  // AI Provider and Settings routes
  app.get('/api/ai/providers', isAuthenticated, async (req: any, res) => {
    try {
      const models = getAvailableModels();
      res.json({
        providers: [
          { id: 'openai', name: 'OpenAI', models: models.openai.models, default: models.openai.default },
          { id: 'gemini', name: 'Google Gemini', models: models.gemini.models, default: models.gemini.default },
          { id: 'claude', name: 'Anthropic Claude', models: models.claude.models, default: models.claude.default },
        ]
      });
    } catch (error) {
      console.error("Error fetching AI providers:", error);
      res.status(500).json({ message: "Failed to fetch AI providers" });
    }
  });

  app.get('/api/ai/settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      let settings = await storage.getUserAiSettings(userId);
      
      // Return default settings if none exist
      if (!settings) {
        const defaultSettings = {
          id: '',
          userId,
          defaultProvider: 'openai',
          defaultModel: 'gpt-5',
          fallbackProvider: null,
          fallbackModel: null,
          openaiEnabled: true,
          openaiApiKey: null,
          claudeEnabled: false,
          claudeApiKey: null,
          geminiEnabled: false,
          geminiApiKey: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        return res.json({
          ...defaultSettings,
          openaiApiKey: null,
          claudeApiKey: null,
          geminiApiKey: null,
        });
      }
      
      // Hide API keys in response (only show if set)
      const response = {
        ...settings,
        openaiApiKey: settings.openaiApiKey ? '***configured***' : null,
        claudeApiKey: settings.claudeApiKey ? '***configured***' : null,
        geminiApiKey: settings.geminiApiKey ? '***configured***' : null,
      };
      
      res.json(response);
    } catch (error) {
      console.error("Error fetching AI settings:", error);
      res.status(500).json({ message: "Failed to fetch AI settings" });
    }
  });

  app.post('/api/ai/settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const settingsData = insertAiSettingsSchema.parse({ ...req.body, userId });
      
      // Check if settings already exist
      const existing = await storage.getUserAiSettings(userId);
      if (existing) {
        return res.status(409).json({ message: "AI settings already exist, use PUT to update" });
      }
      
      const settings = await storage.createAiSettings(settingsData);
      
      // Hide API keys in response
      const response = {
        ...settings,
        openaiApiKey: settings.openaiApiKey ? '***configured***' : null,
        claudeApiKey: settings.claudeApiKey ? '***configured***' : null,
        geminiApiKey: settings.geminiApiKey ? '***configured***' : null,
      };
      
      res.json(response);
    } catch (error) {
      console.error("Error creating AI settings:", error);
      res.status(500).json({ message: "Failed to create AI settings" });
    }
  });

  app.put('/api/ai/settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const updates = updateAiSettingsSchema.parse(req.body);
      
      // Check if settings exist
      let settings = await storage.getUserAiSettings(userId);
      
      if (!settings) {
        // Create default settings if none exist
        const defaultSettings = insertAiSettingsSchema.parse({
          userId,
          defaultProvider: 'openai',
          defaultModel: 'gpt-5',
          openaiEnabled: true,
          ...updates,
        });
        settings = await storage.createAiSettings(defaultSettings);
      } else {
        settings = await storage.updateAiSettings(userId, updates);
      }
      
      // Hide API keys in response
      const response = {
        ...settings,
        openaiApiKey: settings.openaiApiKey ? '***configured***' : null,
        claudeApiKey: settings.claudeApiKey ? '***configured***' : null,
        geminiApiKey: settings.geminiApiKey ? '***configured***' : null,
      };
      
      res.json(response);
    } catch (error) {
      console.error("Error updating AI settings:", error);
      res.status(500).json({ message: "Failed to update AI settings" });
    }
  });

  app.delete('/api/ai/settings', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      await storage.deleteAiSettings(userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting AI settings:", error);
      res.status(500).json({ message: "Failed to delete AI settings" });
    }
  });

  // Team management routes
  app.get('/api/teams', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const teams = await storage.getUserTeams(userId);
      res.json(teams);
    } catch (error) {
      console.error("Error fetching teams:", error);
      res.status(500).json({ message: "Failed to fetch teams" });
    }
  });

  app.post('/api/teams', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const teamData = insertTeamSchema.parse({ ...req.body, ownerId: userId });
      const team = await storage.createTeam(teamData);
      res.json(team);
    } catch (error) {
      console.error("Error creating team:", error);
      res.status(500).json({ message: "Failed to create team" });
    }
  });

  app.get('/api/teams/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const team = await storage.getTeam(req.params.id);
      if (!team) {
        return res.status(404).json({ message: "Team not found" });
      }
      
      const userRole = await storage.getUserTeamRole(userId, team.id);
      if (!userRole) {
        return res.status(403).json({ message: "Not a team member" });
      }
      
      res.json(team);
    } catch (error) {
      console.error("Error fetching team:", error);
      res.status(500).json({ message: "Failed to fetch team" });
    }
  });

  app.put('/api/teams/:id', isAuthenticated, requireManageTeam, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const team = await storage.getTeam(req.params.id);
      if (!team) {
        return res.status(404).json({ message: "Team not found" });
      }

      const userRole = await storage.getUserTeamRole(userId, team.id);
      if (userRole !== 'owner' && userRole !== 'admin') {
        return res.status(403).json({ message: "Only owners and admins can update teams" });
      }

      const updates = updateTeamSchema.parse(req.body);
      const updated = await storage.updateTeam(req.params.id, updates);
      res.json(updated);
    } catch (error) {
      console.error("Error updating team:", error);
      res.status(500).json({ message: "Failed to update team" });
    }
  });

  app.delete('/api/teams/:id', isAuthenticated, requireManageTeam, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const team = await storage.getTeam(req.params.id);
      if (!team) {
        return res.status(404).json({ message: "Team not found" });
      }

      if (team.ownerId !== userId) {
        return res.status(403).json({ message: "Only team owners can delete teams" });
      }

      await storage.deleteTeam(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting team:", error);
      res.status(500).json({ message: "Failed to delete team" });
    }
  });

  // Team member routes
  app.get('/api/teams/:teamId/members', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const userRole = await storage.getUserTeamRole(userId, req.params.teamId);
      if (!userRole) {
        return res.status(403).json({ message: "Not a team member" });
      }

      const members = await storage.getTeamMembers(req.params.teamId);
      res.json(members);
    } catch (error) {
      console.error("Error fetching team members:", error);
      res.status(500).json({ message: "Failed to fetch team members" });
    }
  });

  app.post('/api/teams/:teamId/members', isAuthenticated, requireManageTeam, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const userRole = await storage.getUserTeamRole(userId, req.params.teamId);
      if (userRole !== 'owner' && userRole !== 'admin') {
        return res.status(403).json({ message: "Only owners and admins can add members" });
      }

      const role = teamRoleSchema.parse(req.body.role);
      const memberData = insertTeamMemberSchema.parse({ 
        ...req.body, 
        teamId: req.params.teamId,
        role 
      });
      const member = await storage.addTeamMember(memberData);
      res.json(member);
    } catch (error) {
      console.error("Error adding team member:", error);
      res.status(500).json({ message: "Failed to add team member" });
    }
  });

  app.put('/api/teams/:teamId/members/:memberId', isAuthenticated, requireManageTeam, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const userRole = await storage.getUserTeamRole(userId, req.params.teamId);
      if (userRole !== 'owner' && userRole !== 'admin') {
        return res.status(403).json({ message: "Only owners and admins can update member roles" });
      }

      const role = teamRoleSchema.parse(req.body.role);
      const updated = await storage.updateTeamMemberRole(parseInt(req.params.memberId), role);
      res.json(updated);
    } catch (error) {
      console.error("Error updating team member:", error);
      res.status(500).json({ message: "Failed to update team member" });
    }
  });

  app.delete('/api/teams/:teamId/members/:memberId', isAuthenticated, requireManageTeam, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const userRole = await storage.getUserTeamRole(userId, req.params.teamId);
      if (userRole !== 'owner' && userRole !== 'admin') {
        return res.status(403).json({ message: "Only owners and admins can remove members" });
      }

      await storage.removeTeamMember(parseInt(req.params.memberId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing team member:", error);
      res.status(500).json({ message: "Failed to remove team member" });
    }
  });

  // Team chatbot assignment routes
  app.get('/api/teams/:teamId/chatbots', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const userRole = await storage.getUserTeamRole(userId, req.params.teamId);
      if (!userRole) {
        return res.status(403).json({ message: "Not a team member" });
      }

      const chatbots = await storage.getTeamChatbots(req.params.teamId);
      res.json(chatbots);
    } catch (error) {
      console.error("Error fetching team chatbots:", error);
      res.status(500).json({ message: "Failed to fetch team chatbots" });
    }
  });

  app.post('/api/teams/:teamId/chatbots', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const userRole = await storage.getUserTeamRole(userId, req.params.teamId);
      if (userRole !== 'owner' && userRole !== 'admin') {
        return res.status(403).json({ message: "Only owners and admins can assign chatbots" });
      }

      const assignmentData = insertTeamChatbotSchema.parse({ ...req.body, teamId: req.params.teamId });
      const assignment = await storage.assignChatbotToTeam(assignmentData);
      res.json(assignment);
    } catch (error) {
      console.error("Error assigning chatbot:", error);
      res.status(500).json({ message: "Failed to assign chatbot" });
    }
  });

  app.delete('/api/teams/:teamId/chatbots/:assignmentId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.session?.userId || req.user?.claims?.sub;
      const userRole = await storage.getUserTeamRole(userId, req.params.teamId);
      if (userRole !== 'owner' && userRole !== 'admin') {
        return res.status(403).json({ message: "Only owners and admins can unassign chatbots" });
      }

      await storage.unassignChatbotFromTeam(parseInt(req.params.assignmentId));
      res.json({ success: true });
    } catch (error) {
      console.error("Error unassigning chatbot:", error);
      res.status(500).json({ message: "Failed to unassign chatbot" });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time chat
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws: WebSocket, req) => {
    console.log('WebSocket connection established');

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'join') {
          // Join conversation room
          (ws as any).conversationId = message.conversationId;
        } else if (message.type === 'chat') {
          // Handle chat message
          const { chatbotId, content, conversationId } = message;
          
          // Process the message (similar to the POST endpoint)
          // Broadcast response to all clients in the conversation
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
              type: 'response',
              content: 'This is a real-time response', // Would be AI response
              conversationId,
            }));
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      console.log('WebSocket connection closed');
    });
  });

  return httpServer;
}
