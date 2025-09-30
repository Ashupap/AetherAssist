import { createHmac, timingSafeEqual } from 'crypto';
import { logWebhookEcho } from './webhookLogger.js';

interface MessengerConfig {
  pageAccessToken: string;
  verifyToken: string;
  appSecret: string;
}

const getMessengerConfig = (): MessengerConfig | null => {
  const pageAccessToken = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;
  const verifyToken = process.env.FACEBOOK_VERIFY_TOKEN;
  const appSecret = process.env.FACEBOOK_APP_SECRET;

  if (!pageAccessToken || !verifyToken) {
    console.log('Facebook Messenger configuration not complete. Messenger integration disabled.');
    return null;
  }

  return {
    pageAccessToken,
    verifyToken,
    appSecret: appSecret || '',
  };
}

export async function sendMessengerMessage(
  recipientId: string,
  message: string
): Promise<boolean> {
  const config = getMessengerConfig();
  
  if (!config) {
    console.log('Messenger configuration not available. Skipping Messenger message.');
    return false;
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/me/messages?access_token=${config.pageAccessToken}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipient: { id: recipientId },
          message: { text: message },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Messenger send error:', error);
      return false;
    }

    const result = await response.json();
    console.log(`Messenger message sent to ${recipientId}:`, result.message_id);
    return true;
  } catch (error) {
    console.error('Error sending Messenger message:', error);
    return false;
  }
}

export async function sendMessengerTypingIndicator(
  recipientId: string,
  action: 'typing_on' | 'typing_off' = 'typing_on'
): Promise<boolean> {
  const config = getMessengerConfig();
  
  if (!config) {
    return false;
  }

  try {
    const response = await fetch(
      `https://graph.facebook.com/v18.0/me/messages?access_token=${config.pageAccessToken}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          recipient: { id: recipientId },
          sender_action: action,
        }),
      }
    );

    return response.ok;
  } catch (error) {
    console.error('Error sending typing indicator:', error);
    return false;
  }
}

export interface MessengerWebhookMessage {
  senderId: string;
  recipientId: string;
  messageId: string;
  timestamp: number;
  text: string;
}

export function parseMessengerWebhook(body: any): MessengerWebhookMessage[] {
  const messages: MessengerWebhookMessage[] = [];

  if (!body.object || body.object !== 'page') {
    return messages;
  }

  for (const entry of body.entry || []) {
    for (const messagingEvent of entry.messaging || []) {
      // Skip echo messages (messages sent by the bot itself) to prevent reply loops
      if (messagingEvent.message?.is_echo) {
        logWebhookEcho('messenger', messagingEvent.message.mid || 'unknown');
        continue;
      }

      if (messagingEvent.message && messagingEvent.message.text) {
        messages.push({
          senderId: messagingEvent.sender.id,
          recipientId: messagingEvent.recipient.id,
          messageId: messagingEvent.message.mid,
          timestamp: messagingEvent.timestamp,
          text: messagingEvent.message.text,
        });
      }
    }
  }

  return messages;
}

export function verifyMessengerWebhook(
  mode: string,
  token: string,
  challenge: string
): string | null {
  const config = getMessengerConfig();
  
  if (!config) {
    return null;
  }

  if (mode === 'subscribe' && token === config.verifyToken) {
    return challenge;
  }

  return null;
}

export function isMessengerConfigured(): boolean {
  return getMessengerConfig() !== null;
}

export function verifyFacebookSignature(
  signature: string,
  body: Buffer
): boolean {
  const appSecret = process.env.FACEBOOK_APP_SECRET;
  
  if (!appSecret) {
    console.log('Cannot verify Facebook signature: FACEBOOK_APP_SECRET not configured');
    return false;
  }

  try {
    const hmac = createHmac('sha256', appSecret);
    hmac.update(body);
    const expectedSignature = 'sha256=' + hmac.digest('hex');

    // Use constant-time comparison to prevent timing attacks
    if (signature.length !== expectedSignature.length) {
      return false;
    }

    return timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  } catch (error) {
    console.error('Error verifying Facebook signature:', error);
    return false;
  }
}
