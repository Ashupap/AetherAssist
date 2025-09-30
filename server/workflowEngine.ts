import { storage } from "./storage";
import type { WorkflowTrigger, Message, Conversation } from "@shared/schema";

interface WorkflowContext {
  conversationId: string;
  message: Message;
  conversation: Conversation;
  sentiment?: number;
  sentimentConfidence?: number;
  entities?: {
    names: string[];
    emails: string[];
    phoneNumbers: string[];
    productIds: string[];
    orderNumbers: string[];
    organizations: string[];
  };
}

export async function executeWorkflows(context: WorkflowContext, userId: string): Promise<void> {
  const triggers = await storage.getActiveWorkflowTriggers(userId);
  
  for (const trigger of triggers) {
    if (await evaluateTrigger(trigger, context)) {
      await executeAction(trigger, context, userId);
    }
  }
}

async function evaluateTrigger(trigger: WorkflowTrigger, context: WorkflowContext): Promise<boolean> {
  try {
    const condition = trigger.condition ? JSON.parse(trigger.condition) : {};
    
    switch (trigger.triggerType) {
      case 'sentiment_low':
        const minSentiment = condition.minSentiment || 2;
        return (context.sentiment || 5) <= minSentiment;
        
      case 'keyword_match':
        const keywords = condition.keywords || [];
        const messageText = context.message.content.toLowerCase();
        return keywords.some((keyword: string) => messageText.includes(keyword.toLowerCase()));
        
      case 'escalation_needed':
        return context.message.content.toLowerCase().includes('escalate') ||
               context.message.content.toLowerCase().includes('manager') ||
               context.message.content.toLowerCase().includes('supervisor');
        
      case 'response_time_exceeded':
        return false;
        
      default:
        return false;
    }
  } catch (error) {
    console.error('Error evaluating trigger:', error);
    return false;
  }
}

async function executeAction(trigger: WorkflowTrigger, context: WorkflowContext, userId: string): Promise<void> {
  try {
    const actionConfig = trigger.actionConfig ? JSON.parse(trigger.actionConfig) : {};
    
    switch (trigger.actionType) {
      case 'create_escalation':
        const existingEscalations = await storage.getUserEscalations(userId);
        const hasOpenEscalation = existingEscalations.some(
          esc => esc.conversationId === context.conversationId && 
                 esc.status !== 'resolved'
        );
        
        if (!hasOpenEscalation) {
          await storage.createEscalation({
            conversationId: context.conversationId,
            userId,
            title: actionConfig.title || `Auto-escalation: ${trigger.name}`,
            description: actionConfig.description || `Triggered by: ${trigger.triggerType}`,
            priority: actionConfig.priority || 'medium',
            status: 'pending',
          });
          console.log(`Created escalation for conversation ${context.conversationId}`);
        } else {
          console.log(`Skipped duplicate escalation for conversation ${context.conversationId}`);
        }
        break;
        
      case 'assign_to_team':
        console.log(`Would assign to team: ${actionConfig.teamId}`);
        break;
        
      case 'send_notification':
        console.log(`Would send notification: ${actionConfig.message}`);
        break;
        
      default:
        console.log(`Unknown action type: ${trigger.actionType}`);
    }
  } catch (error) {
    console.error('Error executing action:', error);
  }
}
