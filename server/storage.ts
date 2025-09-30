import {
  users,
  chatbots,
  conversationFlows,
  knowledgeBaseArticles,
  conversations,
  messages,
  escalations,
  extractedEntities,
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
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, count, avg } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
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
  
  // Analytics operations
  getChatbotStats(chatbotId: string): Promise<{
    totalConversations: number;
    avgResponseTime: number;
    resolutionRate: number;
    avgSatisfaction: number;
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

  // Analytics operations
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
}

export const storage = new DatabaseStorage();
