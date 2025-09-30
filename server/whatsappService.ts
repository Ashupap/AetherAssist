import type { Chatbot, Conversation, Message } from '@shared/schema';
import { createHmac } from 'crypto';

interface WhatsAppConfig {
  accountSid: string;
  authToken: string;
  phoneNumber: string;
}

const getWhatsAppConfig = (): WhatsAppConfig | null => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const phoneNumber = process.env.TWILIO_WHATSAPP_NUMBER;

  if (!accountSid || !authToken || !phoneNumber) {
    console.log('WhatsApp configuration not complete. WhatsApp integration disabled.');
    return null;
  }

  return {
    accountSid,
    authToken,
    phoneNumber,
  };
};

export async function sendWhatsAppMessage(
  to: string,
  message: string
): Promise<boolean> {
  const config = getWhatsAppConfig();
  
  if (!config) {
    console.log('WhatsApp configuration not available. Skipping WhatsApp message.');
    return false;
  }

  try {
    const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64');
    
    const formData = new URLSearchParams();
    formData.append('From', `whatsapp:${config.phoneNumber}`);
    formData.append('To', `whatsapp:${to}`);
    formData.append('Body', message);

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('WhatsApp send error:', error);
      return false;
    }

    const result = await response.json();
    console.log(`WhatsApp message sent to ${to}:`, result.sid);
    return true;
  } catch (error) {
    console.error('Error sending WhatsApp message:', error);
    return false;
  }
}

export async function sendWhatsAppMediaMessage(
  to: string,
  message: string,
  mediaUrl: string
): Promise<boolean> {
  const config = getWhatsAppConfig();
  
  if (!config) {
    console.log('WhatsApp configuration not available. Skipping WhatsApp message.');
    return false;
  }

  try {
    const auth = Buffer.from(`${config.accountSid}:${config.authToken}`).toString('base64');
    
    const formData = new URLSearchParams();
    formData.append('From', `whatsapp:${config.phoneNumber}`);
    formData.append('To', `whatsapp:${to}`);
    formData.append('Body', message);
    formData.append('MediaUrl', mediaUrl);

    const response = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${config.accountSid}/Messages.json`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('WhatsApp media send error:', error);
      return false;
    }

    const result = await response.json();
    console.log(`WhatsApp media message sent to ${to}:`, result.sid);
    return true;
  } catch (error) {
    console.error('Error sending WhatsApp media message:', error);
    return false;
  }
}

export interface WhatsAppWebhookMessage {
  MessageSid: string;
  From: string;
  To: string;
  Body: string;
  NumMedia?: string;
  MediaUrl0?: string;
  MediaContentType0?: string;
}

export function parseWhatsAppWebhook(body: any): WhatsAppWebhookMessage | null {
  if (!body.From || !body.Body) {
    return null;
  }

  const from = body.From.replace('whatsapp:', '');
  const to = body.To?.replace('whatsapp:', '') || '';

  return {
    MessageSid: body.MessageSid || '',
    From: from,
    To: to,
    Body: body.Body,
    NumMedia: body.NumMedia,
    MediaUrl0: body.MediaUrl0,
    MediaContentType0: body.MediaContentType0,
  };
}

export function isWhatsAppConfigured(): boolean {
  return getWhatsAppConfig() !== null;
}

export function verifyTwilioSignature(
  signature: string,
  url: string,
  params: Record<string, any>
): boolean {
  const config = getWhatsAppConfig();
  
  if (!config) {
    console.log('Cannot verify Twilio signature: WhatsApp not configured');
    return false;
  }

  try {
    const sortedKeys = Object.keys(params).sort();
    let data = url;
    
    for (const key of sortedKeys) {
      data += key + params[key];
    }

    const hmac = createHmac('sha1', config.authToken);
    hmac.update(data);
    const expectedSignature = hmac.digest('base64');

    return signature === expectedSignature;
  } catch (error) {
    console.error('Error verifying Twilio signature:', error);
    return false;
  }
}
