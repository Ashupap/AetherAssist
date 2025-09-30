import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key" 
});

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

export async function generateChatResponse(
  message: string,
  context: ChatMessage[],
  knowledgeBase: string[],
  personality: BotPersonality
): Promise<{ response: string; needsEscalation: boolean; confidence: number }> {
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
- Respond with JSON in this format: { "response": "your response here", "needsEscalation": false, "confidence": 0.9 }
- Confidence should be between 0 and 1 (1 = very confident, 0 = not confident)
- Set needsEscalation to true if the question is too complex or outside your knowledge`;

    const messages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...context.slice(-5), // Keep last 5 messages for context
      { role: 'user', content: message }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: messages,
      response_format: { type: "json_object" },
      max_completion_tokens: 500,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      response: result.response || "I'm sorry, I couldn't process your request. Please try again.",
      needsEscalation: result.needsEscalation || false,
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
    };
  } catch (error) {
    console.error('OpenAI API error:', error);
    return {
      response: "I'm experiencing technical difficulties. Please try again or contact support.",
      needsEscalation: true,
      confidence: 0,
    };
  }
}

export async function analyzeSentiment(text: string): Promise<{
  rating: number,
  confidence: number
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content:
            "You are a sentiment analysis expert. Analyze the sentiment of the text and provide a rating from 1 to 5 stars and a confidence score between 0 and 1. Respond with JSON in this format: { 'rating': number, 'confidence': number }",
        },
        {
          role: "user",
          content: text,
        },
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');

    return {
      rating: Math.max(1, Math.min(5, Math.round(result.rating || 3))),
      confidence: Math.max(0, Math.min(1, result.confidence || 0.5)),
    };
  } catch (error) {
    console.error('Sentiment analysis error:', error);
    return {
      rating: 3,
      confidence: 0,
    };
  }
}

export async function extractKnowledgeFromDocument(text: string): Promise<{
  questions: string[];
  answers: string[];
  topics: string[];
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `Extract frequently asked questions, their answers, and topics from the following document. 
          Respond with JSON in this format: 
          { 
            "questions": ["question1", "question2"], 
            "answers": ["answer1", "answer2"], 
            "topics": ["topic1", "topic2"] 
          }
          Make sure questions and answers arrays have the same length and correspond to each other.`,
        },
        {
          role: "user",
          content: text,
        },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 1000,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    
    return {
      questions: result.questions || [],
      answers: result.answers || [],
      topics: result.topics || [],
    };
  } catch (error) {
    console.error('Knowledge extraction error:', error);
    return {
      questions: [],
      answers: [],
      topics: [],
    };
  }
}

export async function extractEntities(text: string): Promise<{
  names: string[];
  emails: string[];
  phoneNumbers: string[];
  productIds: string[];
  orderNumbers: string[];
  organizations: string[];
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `Extract named entities from customer messages. Identify:
- Person names (customers, employees, contacts)
- Email addresses
- Phone numbers
- Product IDs or SKUs (alphanumeric codes, model numbers)
- Order/tracking numbers
- Organization/company names

Respond with JSON in this format:
{
  "names": ["John Doe"],
  "emails": ["john@example.com"],
  "phoneNumbers": ["+1-555-0100"],
  "productIds": ["SKU-12345", "MODEL-XYZ"],
  "orderNumbers": ["ORD-2023-001"],
  "organizations": ["Acme Corp"]
}

If no entities of a type are found, return an empty array for that type.`,
        },
        {
          role: "user",
          content: text,
        },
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
    console.error('Entity extraction error:', error);
    return {
      names: [],
      emails: [],
      phoneNumbers: [],
      productIds: [],
      orderNumbers: [],
      organizations: [],
    };
  }
}

export async function detectLanguage(text: string): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `Detect the language of the given text. Return the ISO 639-1 two-letter language code (e.g., 'en' for English, 'es' for Spanish, 'fr' for French, 'de' for German, 'zh' for Chinese, 'ja' for Japanese, 'ar' for Arabic, 'hi' for Hindi, 'pt' for Portuguese, 'ru' for Russian).

Respond with JSON in this format:
{ "language": "en" }

If unable to detect, return 'en' as default.`,
        },
        {
          role: "user",
          content: text,
        },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 50,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return result.language || 'en';
  } catch (error) {
    console.error('Language detection error:', error);
    return 'en';
  }
}

export async function translateText(
  text: string,
  sourceLanguage: string,
  targetLanguage: string
): Promise<string> {
  try {
    if (sourceLanguage === targetLanguage) {
      return text;
    }

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: `You are a professional translator. Translate the given text from ${sourceLanguage} to ${targetLanguage}. Maintain the original tone, context, and meaning. 

Respond with JSON in this format:
{ "translation": "translated text here" }`,
        },
        {
          role: "user",
          content: text,
        },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 1000,
    });

    const result = JSON.parse(response.choices[0].message.content || '{}');
    return result.translation || text;
  } catch (error) {
    console.error('Translation error:', error);
    return text;
  }
}
