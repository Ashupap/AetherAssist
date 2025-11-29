import nodemailer from 'nodemailer';
import type { Escalation, Conversation, Chatbot } from '@shared/schema';

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  fromEmail: string;
  fromName: string;
}

const getEmailConfig = (): EmailConfig | null => {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const fromEmail = process.env.FROM_EMAIL;
  const fromName = process.env.FROM_NAME || 'Customer Support Bot';

  if (!host || !port || !user || !pass || !fromEmail) {
    console.log('Email configuration not complete. Email notifications disabled.');
    return null;
  }

  return {
    host,
    port: parseInt(port, 10),
    secure: port === '465',
    user,
    pass,
    fromEmail,
    fromName,
  };
};

export async function sendEscalationEmail(
  escalation: Escalation,
  conversation: Conversation,
  chatbot: Chatbot,
  recipientEmail: string
): Promise<boolean> {
  const config = getEmailConfig();
  
  if (!config) {
    console.log('Email configuration not available. Skipping email notification.');
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    const mailOptions = {
      from: `"${config.fromName}" <${config.fromEmail}>`,
      to: recipientEmail,
      subject: `[${(escalation.priority || 'medium').toUpperCase()}] ${escalation.title}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #f4f4f4; padding: 20px; border-radius: 5px 5px 0 0; }
              .content { background: white; padding: 20px; border: 1px solid #ddd; }
              .footer { background: #f4f4f4; padding: 15px; border-radius: 0 0 5px 5px; font-size: 12px; color: #666; }
              .priority-badge { 
                display: inline-block; 
                padding: 4px 10px; 
                border-radius: 4px; 
                font-weight: bold; 
                font-size: 12px;
              }
              .priority-high, .priority-urgent { background: #fee; color: #c00; }
              .priority-medium { background: #ffeaa7; color: #d63031; }
              .priority-low { background: #e3f2fd; color: #1976d2; }
              .info-row { margin: 10px 0; }
              .label { font-weight: bold; color: #555; }
              .button { 
                display: inline-block; 
                padding: 12px 24px; 
                background: #007bff; 
                color: white; 
                text-decoration: none; 
                border-radius: 5px; 
                margin: 15px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h2 style="margin: 0;">New Escalation: ${chatbot.name}</h2>
                <span class="priority-badge priority-${escalation.priority || 'medium'}">${(escalation.priority || 'medium').toUpperCase()} PRIORITY</span>
              </div>
              
              <div class="content">
                <h3>${escalation.title}</h3>
                
                <div class="info-row">
                  <span class="label">Status:</span> ${escalation.status}
                </div>
                
                <div class="info-row">
                  <span class="label">Customer:</span> ${conversation.customerName || 'Anonymous'} ${conversation.customerEmail ? `(${conversation.customerEmail})` : ''}
                </div>
                
                <div class="info-row">
                  <span class="label">Conversation Started:</span> ${conversation.startedAt ? new Date(conversation.startedAt).toLocaleString() : 'N/A'}
                </div>
                
                ${escalation.description ? `
                <div style="margin: 20px 0; padding: 15px; background: #f9f9f9; border-left: 4px solid #007bff;">
                  <p style="margin: 0;"><strong>Description:</strong></p>
                  <p style="margin: 10px 0 0 0;">${escalation.description}</p>
                </div>
                ` : ''}
                
                <a href="${process.env.BASE_URL || 'http://localhost:5000'}/escalations" class="button">
                  View Escalation Details
                </a>
              </div>
              
              <div class="footer">
                <p style="margin: 0;">This escalation requires your attention. Please respond as soon as possible.</p>
                <p style="margin: 5px 0 0 0;">Escalation ID: ${escalation.id}</p>
              </div>
            </div>
          </body>
        </html>
      `,
      text: `
New Escalation Alert

Priority: ${(escalation.priority || 'medium').toUpperCase()}
Status: ${escalation.status}
Chatbot: ${chatbot.name}

Title: ${escalation.title}

Customer: ${conversation.customerName || 'Anonymous'} ${conversation.customerEmail ? `(${conversation.customerEmail})` : ''}
Conversation Started: ${conversation.startedAt ? new Date(conversation.startedAt).toLocaleString() : 'N/A'}

${escalation.description ? `Description:\n${escalation.description}\n` : ''}

Please log in to view the full details and respond to this escalation.

Escalation ID: ${escalation.id}
      `.trim(),
    };

    await transporter.sendMail(mailOptions);
    console.log(`Escalation email sent to ${recipientEmail} for escalation ${escalation.id}`);
    return true;
  } catch (error) {
    console.error('Error sending escalation email:', error);
    return false;
  }
}

export async function sendEscalationStatusUpdateEmail(
  escalation: Escalation,
  conversation: Conversation,
  chatbot: Chatbot,
  recipientEmail: string,
  previousStatus: string
): Promise<boolean> {
  const config = getEmailConfig();
  
  if (!config) {
    return false;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    const statusEmoji = escalation.status === 'resolved' ? '✅' : escalation.status === 'in_progress' ? '🔄' : '⏳';

    const mailOptions = {
      from: `"${config.fromName}" <${config.fromEmail}>`,
      to: recipientEmail,
      subject: `${statusEmoji} Escalation Status Update: ${escalation.title}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .status-update { padding: 20px; background: #e3f2fd; border-left: 4px solid #1976d2; margin: 20px 0; }
            </style>
          </head>
          <body>
            <div class="container">
              <h2>Escalation Status Update</h2>
              
              <div class="status-update">
                <p><strong>Escalation:</strong> ${escalation.title}</p>
                <p><strong>Status changed from:</strong> ${previousStatus} → <strong>${escalation.status}</strong></p>
                <p><strong>Customer:</strong> ${conversation.customerName || 'Anonymous'}</p>
              </div>
              
              <p>
                <a href="${process.env.BASE_URL || 'http://localhost:5000'}/escalations" 
                   style="display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 5px;">
                  View Escalation
                </a>
              </p>
            </div>
          </body>
        </html>
      `,
      text: `
Escalation Status Update

Escalation: ${escalation.title}
Status: ${previousStatus} → ${escalation.status}
Customer: ${conversation.customerName || 'Anonymous'}

Escalation ID: ${escalation.id}
      `.trim(),
    };

    await transporter.sendMail(mailOptions);
    console.log(`Status update email sent to ${recipientEmail} for escalation ${escalation.id}`);
    return true;
  } catch (error) {
    console.error('Error sending status update email:', error);
    return false;
  }
}

export async function sendEmailVerification(
  email: string,
  firstName: string,
  verificationToken: string
): Promise<boolean> {
  const config = getEmailConfig();
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  const verificationLink = `${baseUrl}/verify-email?token=${verificationToken}`;
  
  if (!config) {
    console.log(`[EMAIL] Verification email would be sent to ${email}`);
    console.log(`[EMAIL] Verification link: ${verificationLink}`);
    return true;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    const mailOptions = {
      from: `"${config.fromName}" <${config.fromEmail}>`,
      to: email,
      subject: 'Verify Your Email Address',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 5px 5px 0 0; text-align: center; }
              .header h1 { color: white; margin: 0; font-size: 24px; }
              .content { background: white; padding: 30px; border: 1px solid #ddd; }
              .footer { background: #f4f4f4; padding: 20px; border-radius: 0 0 5px 5px; font-size: 12px; color: #666; text-align: center; }
              .button { 
                display: inline-block; 
                padding: 15px 30px; 
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white; 
                text-decoration: none; 
                border-radius: 5px; 
                margin: 20px 0;
                font-weight: bold;
              }
              .code-box {
                background: #f4f4f4;
                padding: 15px;
                border-radius: 5px;
                font-family: monospace;
                font-size: 14px;
                word-break: break-all;
                margin: 15px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Welcome to Our Platform!</h1>
              </div>
              
              <div class="content">
                <p>Hi ${firstName || 'there'},</p>
                
                <p>Thank you for registering! Please verify your email address to complete your account setup.</p>
                
                <div style="text-align: center;">
                  <a href="${verificationLink}" class="button">
                    Verify Email Address
                  </a>
                </div>
                
                <p style="margin-top: 20px;">Or copy and paste this link into your browser:</p>
                <div class="code-box">${verificationLink}</div>
                
                <p><strong>This link will expire in 24 hours.</strong></p>
                
                <p>If you didn't create an account, you can safely ignore this email.</p>
              </div>
              
              <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
              </div>
            </div>
          </body>
        </html>
      `,
      text: `
Hi ${firstName || 'there'},

Welcome to our platform! Please verify your email address by clicking the link below:

${verificationLink}

This link will expire in 24 hours.

If you didn't create an account, you can safely ignore this email.
      `.trim(),
    };

    await transporter.sendMail(mailOptions);
    console.log(`Verification email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending verification email:', error);
    return false;
  }
}

export async function sendPasswordResetEmail(
  email: string,
  firstName: string,
  resetToken: string
): Promise<boolean> {
  const config = getEmailConfig();
  const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
  const resetLink = `${baseUrl}/reset-password?token=${resetToken}`;
  
  if (!config) {
    console.log(`[EMAIL] Password reset email would be sent to ${email}`);
    console.log(`[EMAIL] Reset link: ${resetLink}`);
    return true;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    const mailOptions = {
      from: `"${config.fromName}" <${config.fromEmail}>`,
      to: email,
      subject: 'Reset Your Password',
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: #dc3545; padding: 30px; border-radius: 5px 5px 0 0; text-align: center; }
              .header h1 { color: white; margin: 0; font-size: 24px; }
              .content { background: white; padding: 30px; border: 1px solid #ddd; }
              .footer { background: #f4f4f4; padding: 20px; border-radius: 0 0 5px 5px; font-size: 12px; color: #666; text-align: center; }
              .button { 
                display: inline-block; 
                padding: 15px 30px; 
                background: #dc3545;
                color: white; 
                text-decoration: none; 
                border-radius: 5px; 
                margin: 20px 0;
                font-weight: bold;
              }
              .code-box {
                background: #f4f4f4;
                padding: 15px;
                border-radius: 5px;
                font-family: monospace;
                font-size: 14px;
                word-break: break-all;
                margin: 15px 0;
              }
              .warning {
                background: #fff3cd;
                border: 1px solid #ffc107;
                padding: 15px;
                border-radius: 5px;
                margin: 15px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>Password Reset Request</h1>
              </div>
              
              <div class="content">
                <p>Hi ${firstName || 'there'},</p>
                
                <p>We received a request to reset your password. Click the button below to create a new password:</p>
                
                <div style="text-align: center;">
                  <a href="${resetLink}" class="button">
                    Reset Password
                  </a>
                </div>
                
                <p style="margin-top: 20px;">Or copy and paste this link into your browser:</p>
                <div class="code-box">${resetLink}</div>
                
                <div class="warning">
                  <strong>⚠️ This link will expire in 1 hour.</strong>
                </div>
                
                <p>If you didn't request a password reset, please ignore this email or contact support if you have concerns about your account security.</p>
              </div>
              
              <div class="footer">
                <p>This is an automated message. Please do not reply to this email.</p>
                <p>For security reasons, this password reset link can only be used once.</p>
              </div>
            </div>
          </body>
        </html>
      `,
      text: `
Hi ${firstName || 'there'},

We received a request to reset your password. Click the link below to create a new password:

${resetLink}

This link will expire in 1 hour.

If you didn't request a password reset, please ignore this email.
      `.trim(),
    };

    await transporter.sendMail(mailOptions);
    console.log(`Password reset email sent to ${email}`);
    return true;
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return false;
  }
}
