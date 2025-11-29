import {
  users,
  chatbots,
  conversationFlows,
  knowledgeBaseArticles,
  conversations,
  messages,
  escalations,
  extractedEntities,
  processedWebhookMessages,
  teams,
  teamMembers,
  teamChatbots,
  workflowTriggers,
  aiSettings,
  refreshTokens,
  loginAttempts,
  type User,
  type UpsertUser,
  type InsertChatbot,
  type Chatbot,
  type InsertConversationFlow,
  type ConversationFlow,
  type InsertKnowledgeBaseArticle,
  type KnowledgeBaseArticle,
  type InsertConversation,
  type Conversation,
  type InsertMessage,
  type Message,
  type InsertEscalation,
  type Escalation,
  type UpdateEscalation,
  type InsertExtractedEntity,
  type ExtractedEntity,
  type InsertTeam,
  type Team,
  type InsertTeamMember,
  type TeamMember,
  type InsertTeamChatbot,
  type TeamChatbot,
  type InsertWorkflowTrigger,
  type WorkflowTrigger,
  type InsertAiSettings,
  type UpdateAiSettings,
  type AiSettings,
  type InsertRefreshToken,
  type RefreshToken,
  type InsertLoginAttempt,
  type LoginAttempt,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, count, avg, sql, gte, lt } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  createUser(user: UpsertUser & { passwordHash?: string }): Promise<User>;
  updateUserPassword(userId: string, passwordHash: string): Promise<void>;
  setResetToken(userId: string, resetToken: string, resetTokenHash: string, expiresAt: Date): Promise<void>;
  getUserByResetToken(resetToken: string): Promise<User | undefined>;
  getUserByResetTokenHash(tokenHash: string): Promise<User | undefined>;
  clearResetToken(userId: string): Promise<void>;
  
  // Email verification operations
  setEmailVerificationToken(userId: string, token: string, expiresAt: Date): Promise<void>;
  getUserByVerificationToken(token: string): Promise<User | undefined>;
  verifyUserEmail(userId: string): Promise<void>;
  
  // Account lockout operations
  incrementFailedAttempts(userId: string): Promise<number>;
  lockAccount(userId: string, lockedUntil: Date): Promise<void>;
  resetFailedAttempts(userId: string): Promise<void>;
  updateLastLogin(userId: string, ipAddress: string): Promise<void>;
  
  // Refresh token operations
  createRefreshToken(token: InsertRefreshToken): Promise<RefreshToken>;
  getRefreshTokenByHash(tokenHash: string): Promise<RefreshToken | undefined>;
  revokeRefreshToken(tokenId: string): Promise<void>;
  revokeAllUserRefreshTokens(userId: string): Promise<void>;
  cleanupExpiredRefreshTokens(): Promise<void>;
  
  // Login attempt tracking (rate limiting)
  recordLoginAttempt(attempt: InsertLoginAttempt): Promise<LoginAttempt>;
  getRecentLoginAttempts(email: string, ipAddress: string, since: Date): Promise<LoginAttempt[]>;
  cleanupOldLoginAttempts(before: Date): Promise<void>;
  
  // Chatbot operations
  getUserChatbots(userId: string): Promise<Chatbot[]>;
  getChatbot(id: string): Promise<Chatbot | undefined>;
  createChatbot(chatbot: InsertChatbot): Promise<Chatbot>;
  updateChatbot(id: string, updates: Partial<InsertChatbot>): Promise<Chatbot>;
  deleteChatbot(id: string): Promise<void>;
  
  // Conversation flow operations
  getChatbotFlows(chatbotId: string): Promise<ConversationFlow[]>;
  createConversationFlow(flow: InsertConversationFlow): Promise<ConversationFlow>;
  updateConversationFlow(id: string, updates: Partial<InsertConversationFlow>): Promise<ConversationFlow>;
  deleteConversationFlow(id: string): Promise<void>;
  
  // Knowledge base operations
  getUserKnowledgeBaseArticles(userId: string): Promise<KnowledgeBaseArticle[]>;
  getKnowledgeBaseArticle(id: string): Promise<KnowledgeBaseArticle | undefined>;
  createKnowledgeBaseArticle(article: InsertKnowledgeBaseArticle): Promise<KnowledgeBaseArticle>;
  updateKnowledgeBaseArticle(id: string, updates: Partial<InsertKnowledgeBaseArticle>): Promise<KnowledgeBaseArticle>;
  deleteKnowledgeBaseArticle(id: string): Promise<void>;
  
  // Conversation operations
  getChatbotConversations(chatbotId: string): Promise<Conversation[]>;
  getUserConversations(userId: string): Promise<Conversation[]>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversation(id: string, updates: Partial<InsertConversation>): Promise<Conversation>;
  getConversation(id: string): Promise<Conversation | undefined>;
  getConversationByPhone(chatbotId: string, customerPhone: string): Promise<Conversation | undefined>;
  
  // Message operations
  getConversationMessages(conversationId: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  
  // Escalation operations
  getUserEscalations(userId: string): Promise<Escalation[]>;
  createEscalation(escalation: InsertEscalation): Promise<Escalation>;
  updateEscalation(id: string, updates: UpdateEscalation, userId: string): Promise<Escalation | undefined>;
  
  // Extracted entity operations
  getConversationEntities(conversationId: string): Promise<ExtractedEntity[]>;
  createExtractedEntity(entity: InsertExtractedEntity): Promise<ExtractedEntity>;
  
  // Team operations
  getUserTeams(userId: string): Promise<Team[]>;
  getTeam(id: string): Promise<Team | undefined>;
  createTeam(team: InsertTeam): Promise<Team>;
  updateTeam(id: string, updates: Partial<InsertTeam>): Promise<Team>;
  deleteTeam(id: string): Promise<void>;
  
  // Team member operations
  getTeamMembers(teamId: string): Promise<(TeamMember & { user: User })[]>;
  addTeamMember(member: InsertTeamMember): Promise<TeamMember>;
  updateTeamMemberRole(id: number, role: string): Promise<TeamMember>;
  removeTeamMember(id: number): Promise<void>;
  getUserTeamRole(userId: string, teamId: string): Promise<string | undefined>;
  
  // Team chatbot operations
  getTeamChatbots(teamId: string): Promise<(TeamChatbot & { chatbot: Chatbot })[]>;
  assignChatbotToTeam(assignment: InsertTeamChatbot): Promise<TeamChatbot>;
  unassignChatbotFromTeam(id: number): Promise<void>;
  
  // Workflow trigger operations
  getUserWorkflowTriggers(userId: string): Promise<WorkflowTrigger[]>;
  getWorkflowTrigger(id: string): Promise<WorkflowTrigger | undefined>;
  createWorkflowTrigger(trigger: InsertWorkflowTrigger): Promise<WorkflowTrigger>;
  updateWorkflowTrigger(id: string, updates: Partial<InsertWorkflowTrigger>): Promise<WorkflowTrigger>;
  deleteWorkflowTrigger(id: string): Promise<void>;
  getActiveWorkflowTriggers(userId: string): Promise<WorkflowTrigger[]>;
  
  // AI Settings operations
  getUserAiSettings(userId: string): Promise<AiSettings | undefined>;
  createAiSettings(settings: InsertAiSettings): Promise<AiSettings>;
  updateAiSettings(userId: string, updates: UpdateAiSettings): Promise<AiSettings>;
  deleteAiSettings(userId: string): Promise<void>;
  
  // Webhook idempotency operations
  claimMessageProcessing(messageId: string, chatbotId: string, source: string): Promise<boolean>;
  
  // Analytics operations
  getChatbotStats(chatbotId: string): Promise<{
    totalConversations: number;
    avgResponseTime: number;
    resolutionRate: number;
    avgSatisfaction: number;
  }>;
  getTeamStats(teamId: string): Promise<{
    totalMembers: number;
    totalChatbots: number;
    totalConversations: number;
    totalEscalations: number;
    avgSentimentScore: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: UpsertUser & { passwordHash?: string }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .returning();
    return user;
  }

  async updateUserPassword(userId: string, passwordHash: string): Promise<void> {
    await db
      .update(users)
      .set({ 
        passwordHash,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  async setResetToken(userId: string, resetToken: string, resetTokenHash: string, expiresAt: Date): Promise<void> {
    await db
      .update(users)
      .set({ 
        resetToken,
        resetTokenHash,
        resetTokenExpiry: expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  async getUserByResetToken(resetToken: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(and(
        eq(users.resetToken, resetToken),
        sql`${users.resetTokenExpiry} > NOW()`
      ));
    return user;
  }

  async getUserByResetTokenHash(tokenHash: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(and(
        eq(users.resetTokenHash, tokenHash),
        sql`${users.resetTokenExpiry} > NOW()`
      ));
    return user;
  }

  async clearResetToken(userId: string): Promise<void> {
    await db
      .update(users)
      .set({ 
        resetToken: null,
        resetTokenHash: null,
        resetTokenExpiry: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // Email verification operations
  async setEmailVerificationToken(userId: string, token: string, expiresAt: Date): Promise<void> {
    await db
      .update(users)
      .set({
        emailVerificationToken: token,
        emailVerificationExpiry: expiresAt,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  async getUserByVerificationToken(token: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(and(
        eq(users.emailVerificationToken, token),
        sql`${users.emailVerificationExpiry} > NOW()`
      ));
    return user;
  }

  async verifyUserEmail(userId: string): Promise<void> {
    await db
      .update(users)
      .set({
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpiry: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // Account lockout operations
  async incrementFailedAttempts(userId: string): Promise<number> {
    const [result] = await db
      .update(users)
      .set({
        failedLoginAttempts: sql`COALESCE(${users.failedLoginAttempts}, 0) + 1`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning({ failedLoginAttempts: users.failedLoginAttempts });
    return result?.failedLoginAttempts || 0;
  }

  async lockAccount(userId: string, lockedUntil: Date): Promise<void> {
    await db
      .update(users)
      .set({
        lockedUntil,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  async resetFailedAttempts(userId: string): Promise<void> {
    await db
      .update(users)
      .set({
        failedLoginAttempts: 0,
        lockedUntil: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  async updateLastLogin(userId: string, ipAddress: string): Promise<void> {
    await db
      .update(users)
      .set({
        lastLoginAt: new Date(),
        lastLoginIp: ipAddress,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // Refresh token operations
  async createRefreshToken(token: InsertRefreshToken): Promise<RefreshToken> {
    const [refreshToken] = await db
      .insert(refreshTokens)
      .values(token)
      .returning();
    return refreshToken;
  }

  async getRefreshTokenByHash(tokenHash: string): Promise<RefreshToken | undefined> {
    const [token] = await db
      .select()
      .from(refreshTokens)
      .where(and(
        eq(refreshTokens.tokenHash, tokenHash),
        eq(refreshTokens.isRevoked, false),
        sql`${refreshTokens.expiresAt} > NOW()`
      ));
    return token;
  }

  async revokeRefreshToken(tokenId: string): Promise<void> {
    await db
      .update(refreshTokens)
      .set({ isRevoked: true })
      .where(eq(refreshTokens.id, tokenId));
  }

  async revokeAllUserRefreshTokens(userId: string): Promise<void> {
    await db
      .update(refreshTokens)
      .set({ isRevoked: true })
      .where(eq(refreshTokens.userId, userId));
  }

  async cleanupExpiredRefreshTokens(): Promise<void> {
    await db
      .delete(refreshTokens)
      .where(sql`${refreshTokens.expiresAt} < NOW()`);
  }

  // Login attempt tracking (rate limiting)
  async recordLoginAttempt(attempt: InsertLoginAttempt): Promise<LoginAttempt> {
    const [loginAttempt] = await db
      .insert(loginAttempts)
      .values(attempt)
      .returning();
    return loginAttempt;
  }

  async getRecentLoginAttempts(email: string, ipAddress: string, since: Date): Promise<LoginAttempt[]> {
    return await db
      .select()
      .from(loginAttempts)
      .where(and(
        sql`(${loginAttempts.email} = ${email} OR ${loginAttempts.ipAddress} = ${ipAddress})`,
        gte(loginAttempts.attemptedAt, since)
      ))
      .orderBy(desc(loginAttempts.attemptedAt));
  }

  async cleanupOldLoginAttempts(before: Date): Promise<void> {
    await db
      .delete(loginAttempts)
      .where(lt(loginAttempts.attemptedAt, before));
  }

  // Chatbot operations
  async getUserChatbots(userId: string): Promise<Chatbot[]> {
    return await db.select().from(chatbots).where(eq(chatbots.userId, userId)).orderBy(desc(chatbots.createdAt));
  }

  async getChatbot(id: string): Promise<Chatbot | undefined> {
    const [chatbot] = await db.select().from(chatbots).where(eq(chatbots.id, id));
    return chatbot;
  }

  async createChatbot(chatbot: InsertChatbot): Promise<Chatbot> {
    const [newChatbot] = await db.insert(chatbots).values(chatbot).returning();
    return newChatbot;
  }

  async updateChatbot(id: string, updates: Partial<InsertChatbot>): Promise<Chatbot> {
    const [updated] = await db
      .update(chatbots)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(chatbots.id, id))
      .returning();
    return updated;
  }

  async deleteChatbot(id: string): Promise<void> {
    await db.delete(chatbots).where(eq(chatbots.id, id));
  }

  // Conversation flow operations
  async getChatbotFlows(chatbotId: string): Promise<ConversationFlow[]> {
    return await db.select().from(conversationFlows)
      .where(eq(conversationFlows.chatbotId, chatbotId))
      .orderBy(desc(conversationFlows.createdAt));
  }

  async createConversationFlow(flow: InsertConversationFlow): Promise<ConversationFlow> {
    const [newFlow] = await db.insert(conversationFlows).values(flow).returning();
    return newFlow;
  }

  async updateConversationFlow(id: string, updates: Partial<InsertConversationFlow>): Promise<ConversationFlow> {
    const [updated] = await db
      .update(conversationFlows)
      .set(updates)
      .where(eq(conversationFlows.id, id))
      .returning();
    return updated;
  }

  async deleteConversationFlow(id: string): Promise<void> {
    await db.delete(conversationFlows).where(eq(conversationFlows.id, id));
  }

  // Knowledge base operations
  async getUserKnowledgeBaseArticles(userId: string): Promise<KnowledgeBaseArticle[]> {
    return await db.select().from(knowledgeBaseArticles)
      .where(eq(knowledgeBaseArticles.userId, userId))
      .orderBy(desc(knowledgeBaseArticles.createdAt));
  }

  async getKnowledgeBaseArticle(id: string): Promise<KnowledgeBaseArticle | undefined> {
    const [article] = await db.select().from(knowledgeBaseArticles)
      .where(eq(knowledgeBaseArticles.id, id));
    return article;
  }

  async createKnowledgeBaseArticle(article: InsertKnowledgeBaseArticle): Promise<KnowledgeBaseArticle> {
    const [newArticle] = await db.insert(knowledgeBaseArticles).values(article).returning();
    return newArticle;
  }

  async updateKnowledgeBaseArticle(id: string, updates: Partial<InsertKnowledgeBaseArticle>): Promise<KnowledgeBaseArticle> {
    const [updated] = await db
      .update(knowledgeBaseArticles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(knowledgeBaseArticles.id, id))
      .returning();
    return updated;
  }

  async deleteKnowledgeBaseArticle(id: string): Promise<void> {
    await db.delete(knowledgeBaseArticles).where(eq(knowledgeBaseArticles.id, id));
  }

  // Conversation operations
  async getChatbotConversations(chatbotId: string): Promise<Conversation[]> {
    return await db.select().from(conversations)
      .where(eq(conversations.chatbotId, chatbotId))
      .orderBy(desc(conversations.startedAt));
  }

  async getUserConversations(userId: string): Promise<Conversation[]> {
    return await db
      .select({
        id: conversations.id,
        chatbotId: conversations.chatbotId,
        customerName: conversations.customerName,
        customerEmail: conversations.customerEmail,
        status: conversations.status,
        startedAt: conversations.startedAt,
        endedAt: conversations.endedAt,
        satisfaction: conversations.satisfaction,
        duration: conversations.duration,
      })
      .from(conversations)
      .innerJoin(chatbots, eq(conversations.chatbotId, chatbots.id))
      .where(eq(chatbots.userId, userId))
      .orderBy(desc(conversations.startedAt));
  }

  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const [newConversation] = await db.insert(conversations).values(conversation).returning();
    return newConversation;
  }

  async updateConversation(id: string, updates: Partial<InsertConversation>): Promise<Conversation> {
    const [updated] = await db
      .update(conversations)
      .set(updates)
      .where(eq(conversations.id, id))
      .returning();
    return updated;
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation;
  }

  async getConversationByPhone(chatbotId: string, customerPhone: string): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations)
      .where(
        and(
          eq(conversations.chatbotId, chatbotId),
          eq(conversations.customerName, customerPhone)
        )
      )
      .orderBy(desc(conversations.startedAt))
      .limit(1);
    return conversation;
  }

  // Message operations
  async getConversationMessages(conversationId: string): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.timestamp);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db.insert(messages).values(message).returning();
    return newMessage;
  }

  // Escalation operations
  async getUserEscalations(userId: string): Promise<Escalation[]> {
    return await db.select().from(escalations)
      .where(eq(escalations.userId, userId))
      .orderBy(desc(escalations.createdAt));
  }

  async createEscalation(escalation: InsertEscalation): Promise<Escalation> {
    const [newEscalation] = await db.insert(escalations).values(escalation).returning();
    return newEscalation;
  }

  async updateEscalation(id: string, updates: UpdateEscalation, userId: string): Promise<Escalation | undefined> {
    const [updated] = await db
      .update(escalations)
      .set(updates)
      .where(and(
        eq(escalations.id, id),
        eq(escalations.userId, userId)
      ))
      .returning();
    return updated;
  }

  // Extracted entity operations
  async getConversationEntities(conversationId: string): Promise<ExtractedEntity[]> {
    return await db.select().from(extractedEntities)
      .where(eq(extractedEntities.conversationId, conversationId))
      .orderBy(desc(extractedEntities.extractedAt));
  }

  async createExtractedEntity(entity: InsertExtractedEntity): Promise<ExtractedEntity> {
    const [newEntity] = await db.insert(extractedEntities).values(entity).returning();
    return newEntity;
  }

  // Team operations
  async getUserTeams(userId: string): Promise<Team[]> {
    // Get teams where user is owner or member
    const ownedTeams = await db.select().from(teams).where(eq(teams.ownerId, userId));
    const memberTeams = await db.select({ team: teams })
      .from(teamMembers)
      .innerJoin(teams, eq(teamMembers.teamId, teams.id))
      .where(eq(teamMembers.userId, userId));
    
    const allTeams = [...ownedTeams, ...memberTeams.map(m => m.team)];
    const uniqueTeams = Array.from(new Map(allTeams.map(t => [t.id, t])).values());
    return uniqueTeams;
  }

  async getTeam(id: string): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(eq(teams.id, id));
    return team;
  }

  async createTeam(team: InsertTeam): Promise<Team> {
    const [newTeam] = await db.insert(teams).values(team).returning();
    return newTeam;
  }

  async updateTeam(id: string, updates: Partial<InsertTeam>): Promise<Team> {
    const [updated] = await db
      .update(teams)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(teams.id, id))
      .returning();
    return updated;
  }

  async deleteTeam(id: string): Promise<void> {
    await db.delete(teams).where(eq(teams.id, id));
  }

  // Team member operations
  async getTeamMembers(teamId: string): Promise<(TeamMember & { user: User })[]> {
    const results = await db.select()
      .from(teamMembers)
      .innerJoin(users, eq(teamMembers.userId, users.id))
      .where(eq(teamMembers.teamId, teamId));
    
    return results.map(r => ({ ...r.team_members, user: r.users }));
  }

  async addTeamMember(member: InsertTeamMember): Promise<TeamMember> {
    const [newMember] = await db.insert(teamMembers).values(member).returning();
    return newMember;
  }

  async updateTeamMemberRole(id: number, role: string): Promise<TeamMember> {
    const [updated] = await db
      .update(teamMembers)
      .set({ role })
      .where(eq(teamMembers.id, id))
      .returning();
    return updated;
  }

  async removeTeamMember(id: number): Promise<void> {
    await db.delete(teamMembers).where(eq(teamMembers.id, id));
  }

  async getUserHighestRole(userId: string): Promise<'owner' | 'admin' | 'manager' | 'agent' | null> {
    // Check if user owns any team
    const ownedTeams = await db.select().from(teams).where(eq(teams.ownerId, userId)).limit(1);
    if (ownedTeams.length > 0) {
      return 'owner';
    }

    // Check user's roles in teams they're a member of
    const memberships = await db.select().from(teamMembers).where(eq(teamMembers.userId, userId));
    
    const roles = memberships.map(m => m.role);
    if (roles.includes('admin')) return 'admin';
    if (roles.includes('manager')) return 'manager';
    if (roles.includes('agent')) return 'agent';
    
    return null;
  }

  async getUserRoleInTeam(userId: string, teamId: string): Promise<'owner' | 'admin' | 'manager' | 'agent' | null> {
    // Check if user owns this team
    const [team] = await db.select().from(teams).where(and(eq(teams.id, teamId), eq(teams.ownerId, userId)));
    if (team) {
      return 'owner';
    }

    // Check user's role as member
    const [membership] = await db.select().from(teamMembers)
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)));
    
    if (membership) {
      return membership.role as 'admin' | 'manager' | 'agent';
    }

    return null;
  }

  async getUserTeamRole(userId: string, teamId: string): Promise<string | undefined> {
    // Check if owner
    const [team] = await db.select().from(teams)
      .where(and(eq(teams.id, teamId), eq(teams.ownerId, userId)));
    if (team) return 'owner';
    
    // Check member role
    const [member] = await db.select().from(teamMembers)
      .where(and(eq(teamMembers.teamId, teamId), eq(teamMembers.userId, userId)));
    return member?.role;
  }

  // Team chatbot operations
  async getTeamChatbots(teamId: string): Promise<(TeamChatbot & { chatbot: Chatbot })[]> {
    const results = await db.select()
      .from(teamChatbots)
      .innerJoin(chatbots, eq(teamChatbots.chatbotId, chatbots.id))
      .where(eq(teamChatbots.teamId, teamId));
    
    return results.map(r => ({ ...r.team_chatbots, chatbot: r.chatbots }));
  }

  async assignChatbotToTeam(assignment: InsertTeamChatbot): Promise<TeamChatbot> {
    const [newAssignment] = await db.insert(teamChatbots).values(assignment).returning();
    return newAssignment;
  }

  async unassignChatbotFromTeam(id: number): Promise<void> {
    await db.delete(teamChatbots).where(eq(teamChatbots.id, id));
  }

  // Workflow trigger operations
  async getUserWorkflowTriggers(userId: string): Promise<WorkflowTrigger[]> {
    return await db.select().from(workflowTriggers)
      .where(eq(workflowTriggers.userId, userId))
      .orderBy(desc(workflowTriggers.createdAt));
  }

  async getWorkflowTrigger(id: string): Promise<WorkflowTrigger | undefined> {
    const [trigger] = await db.select().from(workflowTriggers).where(eq(workflowTriggers.id, id));
    return trigger;
  }

  async createWorkflowTrigger(trigger: InsertWorkflowTrigger): Promise<WorkflowTrigger> {
    const [newTrigger] = await db.insert(workflowTriggers).values(trigger).returning();
    return newTrigger;
  }

  async updateWorkflowTrigger(id: string, updates: Partial<InsertWorkflowTrigger>): Promise<WorkflowTrigger> {
    const [updated] = await db
      .update(workflowTriggers)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(workflowTriggers.id, id))
      .returning();
    return updated;
  }

  async deleteWorkflowTrigger(id: string): Promise<void> {
    await db.delete(workflowTriggers).where(eq(workflowTriggers.id, id));
  }

  async getActiveWorkflowTriggers(userId: string): Promise<WorkflowTrigger[]> {
    return await db.select().from(workflowTriggers)
      .where(and(
        eq(workflowTriggers.userId, userId),
        eq(workflowTriggers.isActive, true)
      ));
  }

  // Webhook idempotency operations
  async claimMessageProcessing(messageId: string, chatbotId: string, source: string): Promise<boolean> {
    const inserted = await db.insert(processedWebhookMessages).values({
      messageId,
      chatbotId,
      source,
    }).onConflictDoNothing({
      target: [
        processedWebhookMessages.messageId,
        processedWebhookMessages.chatbotId,
        processedWebhookMessages.source,
      ],
    }).returning({ id: processedWebhookMessages.id });
    
    // If insert succeeded and returned a row, we claimed it (returns true)
    // If conflict (already exists), no row returned, we don't claim it (returns false)
    // If DB error, let it throw so webhook returns 500 and provider retries
    return inserted.length > 0;
  }

  // Analytics operations
  async getTeamStats(teamId: string): Promise<{
    totalMembers: number;
    totalChatbots: number;
    totalConversations: number;
    totalEscalations: number;
    avgSentimentScore: number;
  }> {
    const [membersResult] = await db
      .select({ count: count() })
      .from(teamMembers)
      .where(eq(teamMembers.teamId, teamId));

    const [chatbotsResult] = await db
      .select({ count: count() })
      .from(teamChatbots)
      .where(eq(teamChatbots.teamId, teamId));

    const teamChatbotIds = await db
      .select({ chatbotId: teamChatbots.chatbotId })
      .from(teamChatbots)
      .where(eq(teamChatbots.teamId, teamId));

    const chatbotIds = teamChatbotIds.map(tc => tc.chatbotId);

    let totalConversations = 0;
    let totalEscalations = 0;
    let avgSentimentScore = 0;

    if (chatbotIds.length > 0) {
      // Aggregate across ALL team chatbots
      for (const chatbotId of chatbotIds) {
        const [conversationsResult] = await db
          .select({ count: count() })
          .from(conversations)
          .where(eq(conversations.chatbotId, chatbotId));
        totalConversations += conversationsResult?.count || 0;

        const [escalationsResult] = await db
          .select({ count: count() })
          .from(escalations)
          .innerJoin(conversations, eq(escalations.conversationId, conversations.id))
          .where(eq(conversations.chatbotId, chatbotId));
        totalEscalations += escalationsResult?.count || 0;
      }

      // Calculate average sentiment across all team chatbot conversations
      const [sentimentResult] = await db
        .select({ avg: avg(messages.sentiment) })
        .from(messages)
        .innerJoin(conversations, eq(messages.conversationId, conversations.id))
        .innerJoin(teamChatbots, eq(conversations.chatbotId, teamChatbots.chatbotId))
        .where(eq(teamChatbots.teamId, teamId));
      avgSentimentScore = Number(sentimentResult?.avg) || 0;
    }

    return {
      totalMembers: membersResult?.count || 0,
      totalChatbots: chatbotsResult?.count || 0,
      totalConversations,
      totalEscalations,
      avgSentimentScore: Math.round(avgSentimentScore * 10) / 10,
    };
  }

  async getChatbotStats(chatbotId: string): Promise<{
    totalConversations: number;
    avgResponseTime: number;
    resolutionRate: number;
    avgSatisfaction: number;
  }> {
    const [totalResult] = await db
      .select({ count: count() })
      .from(conversations)
      .where(eq(conversations.chatbotId, chatbotId));

    const [resolvedResult] = await db
      .select({ count: count() })
      .from(conversations)
      .where(and(
        eq(conversations.chatbotId, chatbotId),
        eq(conversations.status, 'resolved')
      ));

    const [satisfactionResult] = await db
      .select({ avg: avg(conversations.satisfaction) })
      .from(conversations)
      .where(and(
        eq(conversations.chatbotId, chatbotId),
        eq(conversations.status, 'resolved')
      ));

    const totalConversations = totalResult.count || 0;
    const resolvedConversations = resolvedResult.count || 0;
    const resolutionRate = totalConversations > 0 ? (resolvedConversations / totalConversations) * 100 : 0;
    
    return {
      totalConversations,
      avgResponseTime: 1.2, // This would be calculated from message timestamps
      resolutionRate: Math.round(resolutionRate),
      avgSatisfaction: Number(satisfactionResult.avg) || 0,
    };
  }

  // AI Settings operations
  async getUserAiSettings(userId: string): Promise<AiSettings | undefined> {
    const [settings] = await db.select().from(aiSettings).where(eq(aiSettings.userId, userId));
    return settings;
  }

  async createAiSettings(settings: InsertAiSettings): Promise<AiSettings> {
    const [newSettings] = await db.insert(aiSettings).values(settings).returning();
    return newSettings;
  }

  async updateAiSettings(userId: string, updates: UpdateAiSettings): Promise<AiSettings> {
    const [updated] = await db
      .update(aiSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(aiSettings.userId, userId))
      .returning();
    return updated;
  }

  async deleteAiSettings(userId: string): Promise<void> {
    await db.delete(aiSettings).where(eq(aiSettings.userId, userId));
  }
}

export const storage = new DatabaseStorage();
