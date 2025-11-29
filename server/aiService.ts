import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";
import type { AiSettings, AiProvider } from "@shared/schema";

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface BotPersonality {
  tone: string;
  style: string;
  helpfulness: string;
  formality: string;
}

export interface ChatResponse {
  response: string;
  needsEscalation: boolean;
  confidence: number;
}

export interface SentimentResult {
  rating: number;
  confidence: number;
}

export interface EntitiesResult {
  names: string[];
  emails: string[];
  phoneNumbers: string[];
  productIds: string[];
  orderNumbers: string[];
  organizations: string[];
}

export interface AIProvider {
  name: string;
  generateChatResponse(
    message: string,
    context: ChatMessage[],
    knowledgeBase: string[],
    personality: BotPersonality
  ): Promise<ChatResponse>;
  analyzeSentiment(text: string): Promise<SentimentResult>;
  extractEntities(text: string): Promise<EntitiesResult>;
  detectLanguage(text: string): Promise<string>;
  translateText(text: string, sourceLanguage: string, targetLanguage: string): Promise<string>;
}

const AI_MODELS = {
  openai: {
    default: "gpt-5",
    models: ["gpt-5", "gpt-4.1", "gpt-4.1-mini", "gpt-4.1-nano"]
  },
  gemini: {
    default: "gemini-2.5-pro",
    models: ["gemini-3-pro-preview", "gemini-2.5-pro", "gemini-2.5-flash"]
  },
  claude: {
    default: "claude-sonnet-4-5",
    models: ["claude-opus-4-1", "claude-sonnet-4-5", "claude-haiku-4-5"]
  }
};

export function getAvailableModels(): typeof AI_MODELS {
  return AI_MODELS;
}

class OpenAIProvider implements AIProvider {
  name = "openai";
  private client: OpenAI;
  private model: string;

  constructor(apiKey?: string, model?: string) {
    this.client = new OpenAI({
      apiKey: apiKey || process.env.OPENAI_API_KEY || "default_key"
    });
    this.model = model || AI_MODELS.openai.default;
  }

  async generateChatResponse(
    message: string,
    context: ChatMessage[],
    knowledgeBase: string[],
    personality: BotPersonality
  ): Promise<ChatResponse> {
    try {
      const systemPrompt = `You are a helpful customer support chatbot with the following personality:
- Tone: ${personality.tone}
- Style: ${personality.style}
- Helpfulness: ${personality.helpfulness}
- Formality: ${personality.formality}

Knowledge Base Information:
${knowledgeBase.join('\n\n')}

Instructions:
- Answer customer questions using the knowledge base information when relevant
- If you cannot answer confidently or the question seems complex, indicate that it needs escalation
- Always be helpful and maintain the specified personality
- Respond with JSON in this format: { "response": "your response here", "needsEscalation": false, "confidence": 0.9 }`;

      const messages: ChatMessage[] = [
        { role: 'system', content: systemPrompt },
        ...context.slice(-5),
        { role: 'user', content: message }
      ];

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: messages,
        response_format: { type: "json_object" },
        max_completion_tokens: 500,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        response: result.response || "I'm sorry, I couldn't process your request.",
        needsEscalation: result.needsEscalation || false,
        confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      };
    } catch (error) {
      console.error('OpenAI chat error:', error);
      return {
        response: "I'm experiencing technical difficulties. Please try again.",
        needsEscalation: true,
        confidence: 0,
      };
    }
  }

  async analyzeSentiment(text: string): Promise<SentimentResult> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: "system",
            content: "Analyze sentiment. Respond with JSON: { 'rating': number (1-5), 'confidence': number (0-1) }",
          },
          { role: "user", content: text },
        ],
        response_format: { type: "json_object" },
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        rating: Math.max(1, Math.min(5, Math.round(result.rating || 3))),
        confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      };
    } catch (error) {
      console.error('OpenAI sentiment error:', error);
      return { rating: 3, confidence: 0 };
    }
  }

  async extractEntities(text: string): Promise<EntitiesResult> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: "system",
            content: `Extract named entities from text. Respond with JSON:
{
  "names": [], "emails": [], "phoneNumbers": [],
  "productIds": [], "orderNumbers": [], "organizations": []
}`,
          },
          { role: "user", content: text },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 300,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        names: result.names || [],
        emails: result.emails || [],
        phoneNumbers: result.phoneNumbers || [],
        productIds: result.productIds || [],
        orderNumbers: result.orderNumbers || [],
        organizations: result.organizations || [],
      };
    } catch (error) {
      console.error('OpenAI entities error:', error);
      return { names: [], emails: [], phoneNumbers: [], productIds: [], orderNumbers: [], organizations: [] };
    }
  }

  async detectLanguage(text: string): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: "system",
            content: 'Detect language. Respond with JSON: { "language": "en" } using ISO 639-1 codes.',
          },
          { role: "user", content: text },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 50,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result.language || 'en';
    } catch (error) {
      console.error('OpenAI language detection error:', error);
      return 'en';
    }
  }

  async translateText(text: string, sourceLanguage: string, targetLanguage: string): Promise<string> {
    if (sourceLanguage === targetLanguage) return text;
    
    try {
      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: "system",
            content: `Translate from ${sourceLanguage} to ${targetLanguage}. Respond with JSON: { "translation": "..." }`,
          },
          { role: "user", content: text },
        ],
        response_format: { type: "json_object" },
        max_completion_tokens: 1000,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return result.translation || text;
    } catch (error) {
      console.error('OpenAI translation error:', error);
      return text;
    }
  }
}

class ClaudeProvider implements AIProvider {
  name = "claude";
  private client: Anthropic;
  private model: string;

  constructor(apiKey?: string, model?: string) {
    this.client = new Anthropic({
      apiKey: apiKey || process.env.ANTHROPIC_API_KEY || process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY || ""
    });
    this.model = model || AI_MODELS.claude.default;
  }

  async generateChatResponse(
    message: string,
    context: ChatMessage[],
    knowledgeBase: string[],
    personality: BotPersonality
  ): Promise<ChatResponse> {
    try {
      const systemPrompt = `You are a helpful customer support chatbot with the following personality:
- Tone: ${personality.tone}
- Style: ${personality.style}
- Helpfulness: ${personality.helpfulness}
- Formality: ${personality.formality}

Knowledge Base Information:
${knowledgeBase.join('\n\n')}

Instructions:
- Answer customer questions using the knowledge base information when relevant
- If you cannot answer confidently or the question seems complex, indicate that it needs escalation
- Always be helpful and maintain the specified personality
- Respond with JSON in this format: { "response": "your response here", "needsEscalation": false, "confidence": 0.9 }`;

      const messages = context.slice(-5).map(m => ({
        role: m.role === 'assistant' ? 'assistant' as const : 'user' as const,
        content: m.content
      }));
      messages.push({ role: 'user', content: message });

      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 500,
        system: systemPrompt,
        messages: messages,
      });

      const text = response.content[0].type === 'text' ? response.content[0].text : '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const result = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

      return {
        response: result.response || text || "I'm sorry, I couldn't process your request.",
        needsEscalation: result.needsEscalation || false,
        confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      };
    } catch (error) {
      console.error('Claude chat error:', error);
      return {
        response: "I'm experiencing technical difficulties. Please try again.",
        needsEscalation: true,
        confidence: 0,
      };
    }
  }

  async analyzeSentiment(text: string): Promise<SentimentResult> {
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 100,
        system: "Analyze sentiment. Respond with JSON only: { \"rating\": number (1-5), \"confidence\": number (0-1) }",
        messages: [{ role: 'user', content: text }],
      });

      const content = response.content[0].type === 'text' ? response.content[0].text : '{}';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const result = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      
      return {
        rating: Math.max(1, Math.min(5, Math.round(result.rating || 3))),
        confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
      };
    } catch (error) {
      console.error('Claude sentiment error:', error);
      return { rating: 3, confidence: 0 };
    }
  }

  async extractEntities(text: string): Promise<EntitiesResult> {
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 300,
        system: `Extract named entities from text. Respond with JSON only:
{ "names": [], "emails": [], "phoneNumbers": [], "productIds": [], "orderNumbers": [], "organizations": [] }`,
        messages: [{ role: 'user', content: text }],
      });

      const content = response.content[0].type === 'text' ? response.content[0].text : '{}';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const result = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      
      return {
        names: result.names || [],
        emails: result.emails || [],
        phoneNumbers: result.phoneNumbers || [],
        productIds: result.productIds || [],
        orderNumbers: result.orderNumbers || [],
        organizations: result.organizations || [],
      };
    } catch (error) {
      console.error('Claude entities error:', error);
      return { names: [], emails: [], phoneNumbers: [], productIds: [], orderNumbers: [], organizations: [] };
    }
  }

  async detectLanguage(text: string): Promise<string> {
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 50,
        system: 'Detect language. Respond with JSON only: { "language": "en" } using ISO 639-1 codes.',
        messages: [{ role: 'user', content: text }],
      });

      const content = response.content[0].type === 'text' ? response.content[0].text : '{}';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const result = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      return result.language || 'en';
    } catch (error) {
      console.error('Claude language detection error:', error);
      return 'en';
    }
  }

  async translateText(text: string, sourceLanguage: string, targetLanguage: string): Promise<string> {
    if (sourceLanguage === targetLanguage) return text;
    
    try {
      const response = await this.client.messages.create({
        model: this.model,
        max_tokens: 1000,
        system: `Translate from ${sourceLanguage} to ${targetLanguage}. Respond with JSON only: { "translation": "..." }`,
        messages: [{ role: 'user', content: text }],
      });

      const content = response.content[0].type === 'text' ? response.content[0].text : '{}';
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      const result = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      return result.translation || text;
    } catch (error) {
      console.error('Claude translation error:', error);
      return text;
    }
  }
}

class GeminiProvider implements AIProvider {
  name = "gemini";
  private client: GoogleGenerativeAI;
  private model: string;

  constructor(apiKey?: string, model?: string) {
    const key = apiKey || process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.AI_INTEGRATIONS_GEMINI_API_KEY || "";
    this.client = new GoogleGenerativeAI(key);
    this.model = model || AI_MODELS.gemini.default;
  }

  async generateChatResponse(
    message: string,
    context: ChatMessage[],
    knowledgeBase: string[],
    personality: BotPersonality
  ): Promise<ChatResponse> {
    try {
      const model = this.client.getGenerativeModel({ model: this.model });
      
      const systemPrompt = `You are a helpful customer support chatbot with the following personality:
- Tone: ${personality.tone}
- Style: ${personality.style}
- Helpfulness: ${personality.helpfulness}
- Formality: ${personality.formality}

Knowledge Base Information:
${knowledgeBase.join('\n\n')}

Instructions:
- Answer customer questions using the knowledge base information when relevant
- If you cannot answer confidently or the question seems complex, indicate that it needs escalation
- Always be helpful and maintain the specified personality
- Respond with JSON in this format: { "response": "your response here", "needsEscalation": false, "confidence": 0.9 }`;

      const contextText = context.slice(-5).map(m => `${m.role}: ${m.content}`).join('\n');
      const prompt = `${systemPrompt}\n\nContext:\n${contextText}\n\nUser: ${message}\n\nRespond with JSON only:`;

      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};

      return {
        response: parsed.response || text || "I'm sorry, I couldn't process your request.",
        needsEscalation: parsed.needsEscalation || false,
        confidence: Math.max(0, Math.min(1, parsed.confidence || 0.5)),
      };
    } catch (error) {
      console.error('Gemini chat error:', error);
      return {
        response: "I'm experiencing technical difficulties. Please try again.",
        needsEscalation: true,
        confidence: 0,
      };
    }
  }

  async analyzeSentiment(text: string): Promise<SentimentResult> {
    try {
      const model = this.client.getGenerativeModel({ model: this.model });
      const prompt = `Analyze the sentiment of this text and respond with JSON only: { "rating": number (1-5), "confidence": number (0-1) }\n\nText: ${text}`;
      
      const result = await model.generateContent(prompt);
      const response = result.response.text();
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      
      return {
        rating: Math.max(1, Math.min(5, Math.round(parsed.rating || 3))),
        confidence: Math.max(0, Math.min(1, parsed.confidence || 0.5)),
      };
    } catch (error) {
      console.error('Gemini sentiment error:', error);
      return { rating: 3, confidence: 0 };
    }
  }

  async extractEntities(text: string): Promise<EntitiesResult> {
    try {
      const model = this.client.getGenerativeModel({ model: this.model });
      const prompt = `Extract named entities from this text. Respond with JSON only:
{ "names": [], "emails": [], "phoneNumbers": [], "productIds": [], "orderNumbers": [], "organizations": [] }

Text: ${text}`;
      
      const result = await model.generateContent(prompt);
      const response = result.response.text();
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      
      return {
        names: parsed.names || [],
        emails: parsed.emails || [],
        phoneNumbers: parsed.phoneNumbers || [],
        productIds: parsed.productIds || [],
        orderNumbers: parsed.orderNumbers || [],
        organizations: parsed.organizations || [],
      };
    } catch (error) {
      console.error('Gemini entities error:', error);
      return { names: [], emails: [], phoneNumbers: [], productIds: [], orderNumbers: [], organizations: [] };
    }
  }

  async detectLanguage(text: string): Promise<string> {
    try {
      const model = this.client.getGenerativeModel({ model: this.model });
      const prompt = `Detect the language of this text. Respond with JSON only: { "language": "en" } using ISO 639-1 codes.\n\nText: ${text}`;
      
      const result = await model.generateContent(prompt);
      const response = result.response.text();
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      return parsed.language || 'en';
    } catch (error) {
      console.error('Gemini language detection error:', error);
      return 'en';
    }
  }

  async translateText(text: string, sourceLanguage: string, targetLanguage: string): Promise<string> {
    if (sourceLanguage === targetLanguage) return text;
    
    try {
      const model = this.client.getGenerativeModel({ model: this.model });
      const prompt = `Translate from ${sourceLanguage} to ${targetLanguage}. Respond with JSON only: { "translation": "..." }\n\nText: ${text}`;
      
      const result = await model.generateContent(prompt);
      const response = result.response.text();
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : {};
      return parsed.translation || text;
    } catch (error) {
      console.error('Gemini translation error:', error);
      return text;
    }
  }
}

export class AIOrchestrator {
  private providers: Map<string, AIProvider> = new Map();
  private defaultProvider: string = 'openai';
  private fallbackProvider?: string;

  constructor(settings?: AiSettings) {
    this.initializeProviders(settings);
  }

  private initializeProviders(settings?: AiSettings) {
    if (settings?.openaiEnabled !== false) {
      this.providers.set('openai', new OpenAIProvider(
        settings?.openaiApiKey || undefined,
        settings?.defaultProvider === 'openai' ? settings?.defaultModel : undefined
      ));
    }
    
    if (settings?.claudeEnabled) {
      this.providers.set('claude', new ClaudeProvider(
        settings?.claudeApiKey || undefined,
        settings?.defaultProvider === 'claude' ? settings?.defaultModel : undefined
      ));
    }
    
    if (settings?.geminiEnabled) {
      this.providers.set('gemini', new GeminiProvider(
        settings?.geminiApiKey || undefined,
        settings?.defaultProvider === 'gemini' ? settings?.defaultModel : undefined
      ));
    }

    this.defaultProvider = settings?.defaultProvider || 'openai';
    this.fallbackProvider = settings?.fallbackProvider || undefined;
  }

  updateSettings(settings: AiSettings) {
    this.providers.clear();
    this.initializeProviders(settings);
  }

  getProvider(providerName?: string): AIProvider {
    const name = providerName === 'default' ? this.defaultProvider : (providerName || this.defaultProvider);
    const provider = this.providers.get(name);
    
    if (!provider) {
      if (this.fallbackProvider) {
        const fallback = this.providers.get(this.fallbackProvider);
        if (fallback) return fallback;
      }
      const firstProvider = this.providers.values().next().value;
      if (firstProvider) return firstProvider;
      
      return new OpenAIProvider();
    }
    
    return provider;
  }

  getProviderWithFallback(providerName?: string): AIProvider {
    return this.getProvider(providerName);
  }

  listEnabledProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}

let globalOrchestrator: AIOrchestrator | null = null;

export function getAIOrchestrator(settings?: AiSettings): AIOrchestrator {
  if (!globalOrchestrator || settings) {
    globalOrchestrator = new AIOrchestrator(settings);
  }
  return globalOrchestrator;
}

export async function generateChatResponse(
  message: string,
  context: ChatMessage[],
  knowledgeBase: string[],
  personality: BotPersonality,
  providerName?: string,
  settings?: AiSettings
): Promise<ChatResponse> {
  const orchestrator = getAIOrchestrator(settings);
  const provider = orchestrator.getProvider(providerName);
  return provider.generateChatResponse(message, context, knowledgeBase, personality);
}

export async function analyzeSentiment(text: string, providerName?: string, settings?: AiSettings): Promise<SentimentResult> {
  const orchestrator = getAIOrchestrator(settings);
  const provider = orchestrator.getProvider(providerName);
  return provider.analyzeSentiment(text);
}

export async function extractEntities(text: string, providerName?: string, settings?: AiSettings): Promise<EntitiesResult> {
  const orchestrator = getAIOrchestrator(settings);
  const provider = orchestrator.getProvider(providerName);
  return provider.extractEntities(text);
}

export async function detectLanguage(text: string, providerName?: string, settings?: AiSettings): Promise<string> {
  const orchestrator = getAIOrchestrator(settings);
  const provider = orchestrator.getProvider(providerName);
  return provider.detectLanguage(text);
}

export async function translateText(text: string, sourceLanguage: string, targetLanguage: string, providerName?: string, settings?: AiSettings): Promise<string> {
  const orchestrator = getAIOrchestrator(settings);
  const provider = orchestrator.getProvider(providerName);
  return provider.translateText(text, sourceLanguage, targetLanguage);
}
