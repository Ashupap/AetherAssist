import { log } from './vite.js';

interface WebhookMetrics {
  signatureValid: number;
  signatureInvalid: number;
  duplicateMessages: number;
  echoMessagesFiltered: number;
  messagesProcessed: number;
  processingErrors: number;
}

const metrics: Record<string, WebhookMetrics> = {
  whatsapp: { signatureValid: 0, signatureInvalid: 0, duplicateMessages: 0, echoMessagesFiltered: 0, messagesProcessed: 0, processingErrors: 0 },
  messenger: { signatureValid: 0, signatureInvalid: 0, duplicateMessages: 0, echoMessagesFiltered: 0, messagesProcessed: 0, processingErrors: 0 },
};

export function logWebhookRequest(
  source: 'whatsapp' | 'messenger',
  chatbotId: string,
  messageId: string,
  action: string
) {
  log(`[${source.toUpperCase()}] ${action} - ChatbotId: ${chatbotId}, MessageId: ${messageId}`, 'webhook');
}

export function logWebhookSignature(
  source: 'whatsapp' | 'messenger',
  valid: boolean,
  messageId?: string
) {
  if (valid) {
    metrics[source].signatureValid++;
    log(`[${source.toUpperCase()}] Signature verified ${messageId ? `- MessageId: ${messageId}` : ''}`, 'webhook');
  } else {
    metrics[source].signatureInvalid++;
    console.error(`[${source.toUpperCase()}] Invalid signature detected ${messageId ? `- MessageId: ${messageId}` : ''}`);
  }
}

export function logWebhookDuplicate(
  source: 'whatsapp' | 'messenger',
  messageId: string
) {
  metrics[source].duplicateMessages++;
  log(`[${source.toUpperCase()}] Duplicate message skipped - MessageId: ${messageId}`, 'webhook');
}

export function logWebhookProcessed(
  source: 'whatsapp' | 'messenger',
  messageId: string,
  duration: number
) {
  metrics[source].messagesProcessed++;
  log(`[${source.toUpperCase()}] Message processed successfully - MessageId: ${messageId}, Duration: ${duration}ms`, 'webhook');
}

export function logWebhookError(
  source: 'whatsapp' | 'messenger',
  messageId: string,
  error: any,
  context?: string
) {
  metrics[source].processingErrors++;
  const errorMessage = error instanceof Error ? error.message : String(error);
  const contextStr = context ? ` [${context}]` : '';
  console.error(`[${source.toUpperCase()}] Error processing message${contextStr} - MessageId: ${messageId}, Error: ${errorMessage}`, error);
}

export function logWebhookEcho(
  source: 'whatsapp' | 'messenger',
  messageId: string
) {
  metrics[source].echoMessagesFiltered++;
  log(`[${source.toUpperCase()}] Echo message filtered - MessageId: ${messageId}`, 'webhook');
}

export function getWebhookMetrics(source?: 'whatsapp' | 'messenger'): typeof metrics | WebhookMetrics {
  if (source) {
    return { ...metrics[source] };
  }
  return JSON.parse(JSON.stringify(metrics));
}

export function resetWebhookMetrics(source?: 'whatsapp' | 'messenger') {
  const resetMetric = () => ({ 
    signatureValid: 0, 
    signatureInvalid: 0, 
    duplicateMessages: 0, 
    echoMessagesFiltered: 0,
    messagesProcessed: 0, 
    processingErrors: 0 
  });
  
  if (source) {
    metrics[source] = resetMetric();
  } else {
    metrics.whatsapp = resetMetric();
    metrics.messenger = resetMetric();
  }
}

// Log metrics summary every 5 minutes
setInterval(() => {
  const allMetrics = getWebhookMetrics();
  log(`Webhook Metrics Summary: ${JSON.stringify(allMetrics)}`, 'webhook-metrics');
}, 5 * 60 * 1000);
