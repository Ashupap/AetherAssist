import { sql } from 'drizzle-orm';
import {
  index,
  uniqueIndex,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  serial,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (Custom Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  passwordHash: varchar("password_hash"), // Required for custom auth, validated at app level
  resetToken: varchar("reset_token"),
  resetTokenHash: varchar("reset_token_hash"), // Hashed version for secure storage
  resetTokenExpiry: timestamp("reset_token_expiry"),
  emailVerified: boolean("email_verified").default(false),
  emailVerificationToken: varchar("email_verification_token"),
  emailVerificationExpiry: timestamp("email_verification_expiry"),
  authProvider: varchar("auth_provider").default("custom"),
  failedLoginAttempts: integer("failed_login_attempts").default(0),
  lockedUntil: timestamp("locked_until"),
  lastLoginAt: timestamp("last_login_at"),
  lastLoginIp: varchar("last_login_ip"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Refresh tokens for persistent sessions (Remember Me)
export const refreshTokens = pgTable("refresh_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: varchar("token_hash").notNull(), // Hashed refresh token
  expiresAt: timestamp("expires_at").notNull(),
  deviceInfo: varchar("device_info"), // Browser/device identifier
  ipAddress: varchar("ip_address"),
  isRevoked: boolean("is_revoked").default(false),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("IDX_refresh_token_user").on(table.userId),
  index("IDX_refresh_token_expires").on(table.expiresAt),
]);

// Login attempts tracking for rate limiting
export const loginAttempts = pgTable("login_attempts", {
  id: serial("id").primaryKey(),
  email: varchar("email").notNull(),
  ipAddress: varchar("ip_address").notNull(),
  success: boolean("success").default(false),
  attemptedAt: timestamp("attempted_at").defaultNow(),
}, (table) => [
  index("IDX_login_attempts_email").on(table.email),
  index("IDX_login_attempts_ip").on(table.ipAddress),
  index("IDX_login_attempts_time").on(table.attemptedAt),
]);

// Chatbots table
export const chatbots = pgTable("chatbots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  description: text("description"),
  personality: text("personality").default("helpful and friendly"),
  welcomeMessage: text("welcome_message").default("Hello! How can I help you today?"),
  isActive: boolean("is_active").default(true),
  widgetSettings: jsonb("widget_settings").default({}),
  supportedLanguages: text("supported_languages").array().default(sql`ARRAY['en']`),
  defaultLanguage: varchar("default_language").default("en"),
  autoTranslate: boolean("auto_translate").default(false),
  aiProvider: varchar("ai_provider").default("default"), // openai, gemini, claude, or "default" (use org settings)
  aiModel: varchar("ai_model"), // Specific model like gpt-5, gemini-2.5-pro, claude-sonnet-4-5
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Conversation flows table
export const conversationFlows = pgTable("conversation_flows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chatbotId: varchar("chatbot_id").notNull().references(() => chatbots.id, { onDelete: 'cascade' }),
  name: varchar("name").notNull(),
  template: varchar("template").notNull(), // faq, order_support, troubleshooting, appointment
  flowData: jsonb("flow_data").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Knowledge base articles table
export const knowledgeBaseArticles = pgTable("knowledge_base_articles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar("title").notNull(),
  content: text("content").notNull(),
  category: varchar("category").notNull(),
  status: varchar("status").default("active"), // active, draft, archived
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Conversations table
export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chatbotId: varchar("chatbot_id").notNull().references(() => chatbots.id, { onDelete: 'cascade' }),
  customerName: varchar("customer_name"),
  customerEmail: varchar("customer_email"),
  status: varchar("status").default("active"), // active, resolved, escalated
  detectedLanguage: varchar("detected_language").default("en"),
  startedAt: timestamp("started_at").defaultNow(),
  endedAt: timestamp("ended_at"),
  satisfaction: integer("satisfaction"), // 1-5 rating
  duration: integer("duration"), // in seconds
});

// Messages table
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: varchar("conversation_id").notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  sender: varchar("sender").notNull(), // 'bot' or 'customer'
  content: text("content").notNull(),
  originalContent: text("original_content"),
  detectedLanguage: varchar("detected_language"),
  timestamp: timestamp("timestamp").defaultNow(),
  sentiment: integer("sentiment"), // 1-5 rating from sentiment analysis
  sentimentConfidence: integer("sentiment_confidence"), // 0-100 confidence score
});

// Escalations table
export const escalations = pgTable("escalations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  conversationId: varchar("conversation_id").notNull().references(() => conversations.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  description: text("description"),
  priority: varchar("priority").default("medium"), // low, medium, high, urgent
  status: varchar("status").default("pending"), // pending, in_progress, resolved
  createdAt: timestamp("created_at").defaultNow(),
  resolvedAt: timestamp("resolved_at"),
});

// Extracted entities table
export const extractedEntities = pgTable("extracted_entities", {
  id: serial("id").primaryKey(),
  conversationId: varchar("conversation_id").notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  messageId: integer("message_id").references(() => messages.id, { onDelete: 'cascade' }),
  entityType: varchar("entity_type").notNull(), // name, email, phone, product, order, organization
  entityValue: text("entity_value").notNull(),
  extractedAt: timestamp("extracted_at").defaultNow(),
});

// Processed webhook messages table (for idempotency)
export const processedWebhookMessages = pgTable("processed_webhook_messages", {
  id: serial("id").primaryKey(),
  messageId: varchar("message_id").notNull(), // MessageSid for WhatsApp, mid for Messenger
  chatbotId: varchar("chatbot_id").notNull().references(() => chatbots.id, { onDelete: 'cascade' }),
  source: varchar("source").notNull(), // whatsapp, messenger
  processedAt: timestamp("processed_at").defaultNow(),
}, (table) => ({
  uniqueMessageIndex: uniqueIndex("unique_message_idx").on(table.messageId, table.chatbotId, table.source),
}));

// Teams table
export const teams = pgTable("teams", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerId: varchar("owner_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Team members table (junction table with roles)
export const teamMembers = pgTable("team_members", {
  id: serial("id").primaryKey(),
  teamId: varchar("team_id").notNull().references(() => teams.id, { onDelete: 'cascade' }),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: varchar("role").notNull().default("agent"), // admin, manager, agent
  joinedAt: timestamp("joined_at").defaultNow(),
});

// Team chatbots table (junction table for chatbot assignments)
export const teamChatbots = pgTable("team_chatbots", {
  id: serial("id").primaryKey(),
  teamId: varchar("team_id").notNull().references(() => teams.id, { onDelete: 'cascade' }),
  chatbotId: varchar("chatbot_id").notNull().references(() => chatbots.id, { onDelete: 'cascade' }),
  assignedAt: timestamp("assigned_at").defaultNow(),
});

// Workflow triggers table
export const workflowTriggers = pgTable("workflow_triggers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  triggerType: varchar("trigger_type").notNull(), // sentiment_low, keyword_match, escalation_needed, response_time_exceeded
  condition: text("condition"), // JSON string with trigger conditions
  actionType: varchar("action_type").notNull(), // create_escalation, assign_to_team, send_notification
  actionConfig: text("action_config"), // JSON string with action configuration
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// AI Settings table - Organization-level AI provider configuration
export const aiSettings = pgTable("ai_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id).unique(),
  defaultProvider: varchar("default_provider").notNull().default("openai"), // openai, gemini, claude
  defaultModel: varchar("default_model").notNull().default("gpt-5"),
  fallbackProvider: varchar("fallback_provider"), // Optional fallback when primary fails
  fallbackModel: varchar("fallback_model"),
  openaiEnabled: boolean("openai_enabled").default(true),
  geminiEnabled: boolean("gemini_enabled").default(false),
  claudeEnabled: boolean("claude_enabled").default(false),
  openaiApiKey: varchar("openai_api_key"), // Encrypted, optional custom key
  geminiApiKey: varchar("gemini_api_key"), // Encrypted, optional custom key
  claudeApiKey: varchar("claude_api_key"), // Encrypted, optional custom key
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  chatbots: many(chatbots),
  knowledgeBaseArticles: many(knowledgeBaseArticles),
  escalations: many(escalations),
}));

export const chatbotsRelations = relations(chatbots, ({ one, many }) => ({
  user: one(users, {
    fields: [chatbots.userId],
    references: [users.id],
  }),
  conversationFlows: many(conversationFlows),
  conversations: many(conversations),
}));

export const conversationFlowsRelations = relations(conversationFlows, ({ one }) => ({
  chatbot: one(chatbots, {
    fields: [conversationFlows.chatbotId],
    references: [chatbots.id],
  }),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  chatbot: one(chatbots, {
    fields: [conversations.chatbotId],
    references: [chatbots.id],
  }),
  messages: many(messages),
  escalation: one(escalations, {
    fields: [conversations.id],
    references: [escalations.conversationId],
  }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}));

export const escalationsRelations = relations(escalations, ({ one }) => ({
  conversation: one(conversations, {
    fields: [escalations.conversationId],
    references: [conversations.id],
  }),
  user: one(users, {
    fields: [escalations.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertChatbotSchema = createInsertSchema(chatbots).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertConversationFlowSchema = createInsertSchema(conversationFlows).omit({
  id: true,
  createdAt: true,
});

export const insertKnowledgeBaseArticleSchema = createInsertSchema(knowledgeBaseArticles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertConversationSchema = createInsertSchema(conversations).omit({
  id: true,
  startedAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  timestamp: true,
});

export const insertEscalationSchema = createInsertSchema(escalations).omit({
  id: true,
  createdAt: true,
});

export const updateEscalationSchema = insertEscalationSchema.partial().omit({
  userId: true,
  conversationId: true,
});

export const insertExtractedEntitySchema = createInsertSchema(extractedEntities).omit({
  id: true,
  extractedAt: true,
});

export const insertTeamSchema = createInsertSchema(teams).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateTeamSchema = insertTeamSchema.partial().omit({
  ownerId: true,
});

export const insertTeamMemberSchema = createInsertSchema(teamMembers).omit({
  id: true,
  joinedAt: true,
});

export const teamRoleSchema = z.enum(['admin', 'manager', 'agent']);

export const insertTeamChatbotSchema = createInsertSchema(teamChatbots).omit({
  id: true,
  assignedAt: true,
});

export const insertWorkflowTriggerSchema = createInsertSchema(workflowTriggers).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateWorkflowTriggerSchema = insertWorkflowTriggerSchema.partial().omit({
  userId: true,
});

export const triggerTypeSchema = z.enum(['sentiment_low', 'keyword_match', 'escalation_needed', 'response_time_exceeded']);
export const actionTypeSchema = z.enum(['create_escalation', 'assign_to_team', 'send_notification']);

// AI Settings schemas
export const aiProviderSchema = z.enum(['openai', 'gemini', 'claude', 'default']);
export const insertAiSettingsSchema = createInsertSchema(aiSettings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const updateAiSettingsSchema = insertAiSettingsSchema.partial().omit({
  userId: true,
});

// Auth schemas
export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[!@#$%^&*(),.?":{}|<>]/, "Password must contain at least one special character"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().optional().default(false),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  newPassword: z.string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[!@#$%^&*(),.?":{}|<>]/, "Password must contain at least one special character"),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(1, "Verification token is required"),
});

export const resendVerificationSchema = z.object({
  email: z.string().email("Invalid email address"),
});

// Refresh token schemas
export const insertRefreshTokenSchema = createInsertSchema(refreshTokens).omit({
  id: true,
  createdAt: true,
});

export const insertLoginAttemptSchema = createInsertSchema(loginAttempts).omit({
  id: true,
  attemptedAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertChatbot = z.infer<typeof insertChatbotSchema>;
export type Chatbot = typeof chatbots.$inferSelect;
export type InsertConversationFlow = z.infer<typeof insertConversationFlowSchema>;
export type ConversationFlow = typeof conversationFlows.$inferSelect;
export type InsertKnowledgeBaseArticle = z.infer<typeof insertKnowledgeBaseArticleSchema>;
export type KnowledgeBaseArticle = typeof knowledgeBaseArticles.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;
export type Conversation = typeof conversations.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type Message = typeof messages.$inferSelect;
export type InsertEscalation = z.infer<typeof insertEscalationSchema>;
export type Escalation = typeof escalations.$inferSelect;
export type UpdateEscalation = z.infer<typeof updateEscalationSchema>;
export type InsertExtractedEntity = z.infer<typeof insertExtractedEntitySchema>;
export type ExtractedEntity = typeof extractedEntities.$inferSelect;
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type Team = typeof teams.$inferSelect;
export type InsertTeamMember = z.infer<typeof insertTeamMemberSchema>;
export type TeamMember = typeof teamMembers.$inferSelect;
export type InsertTeamChatbot = z.infer<typeof insertTeamChatbotSchema>;
export type TeamChatbot = typeof teamChatbots.$inferSelect;
export type InsertWorkflowTrigger = z.infer<typeof insertWorkflowTriggerSchema>;
export type WorkflowTrigger = typeof workflowTriggers.$inferSelect;
export type InsertAiSettings = z.infer<typeof insertAiSettingsSchema>;
export type UpdateAiSettings = z.infer<typeof updateAiSettingsSchema>;
export type AiSettings = typeof aiSettings.$inferSelect;
export type AiProvider = z.infer<typeof aiProviderSchema>;
export type InsertRefreshToken = z.infer<typeof insertRefreshTokenSchema>;
export type RefreshToken = typeof refreshTokens.$inferSelect;
export type InsertLoginAttempt = z.infer<typeof insertLoginAttemptSchema>;
export type LoginAttempt = typeof loginAttempts.$inferSelect;
