// src/services/ErrorLogger.ts
import { Telegraf } from 'telegraf';

export class ErrorLogger {
  private devBot: Telegraf;
  private adminUserId: string;

  constructor() {
    const devBotToken = process.env.DEV_BOT_TOKEN;
    if (!devBotToken) {
      throw new Error('DEV_BOT_TOKEN not found in environment');
    }

    this.adminUserId = process.env.DEV_ADMIN_USER_ID || '';
    this.devBot = new Telegraf(devBotToken);
  }

  async logError(error: Error, context?: any) {
    if (!this.adminUserId) {
      console.error('DEV_ADMIN_USER_ID not set, cannot send error logs');
      return;
    }

    const timestamp = new Date().toISOString();
    let message = `🚨 <b>ERROR LOG</b>\n\n`;
    message += `<b>Time:</b> ${timestamp}\n`;
    message += `<b>Error:</b> ${error.name}\n`;
    message += `<b>Message:</b> ${error.message}\n\n`;
    
    if (error.stack) {
      message += `<b>Stack:</b>\n<code>${error.stack.slice(0, 500)}</code>\n\n`;
    }

    if (context) {
      message += `<b>Context:</b>\n<code>${JSON.stringify(context, null, 2).slice(0, 300)}</code>`;
    }

    try {
      await this.devBot.telegram.sendMessage(this.adminUserId, message, {
        parse_mode: 'HTML',
      });
    } catch (sendError) {
      console.error('Failed to send error log to dev bot:', sendError);
    }
  }

  async logInfo(message: string) {
    if (!this.adminUserId) return;

    try {
      await this.devBot.telegram.sendMessage(this.adminUserId, `ℹ️ ${message}`);
    } catch (error) {
      console.error('Failed to send info log:', error);
    }
  }

  async logWarning(message: string) {
    if (!this.adminUserId) return;

    try {
      await this.devBot.telegram.sendMessage(this.adminUserId, `⚠️ ${message}`);
    } catch (error) {
      console.error('Failed to send warning log:', error);
    }
  }
}

