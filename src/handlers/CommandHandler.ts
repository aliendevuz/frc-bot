// src/handlers/CommandHandler.ts
import { Context } from 'telegraf';
import { StateManager } from '../core/StateManager';
import { PageType } from '../core/types';
import { BotRenderer } from '../ui/BotRenderer';
import { UserStateRepository } from '../data/repositories/UserStateRepository';

export class CommandHandler {
  constructor(
    private stateManager: StateManager,
    private renderer: BotRenderer,
    private userStateRepo: UserStateRepository
  ) {}

  async handleStart(ctx: Context) {
    const userId = ctx.from!.id.toString();
    const chatId = ctx.chat!.id;

    let userState = this.stateManager.getUserState(userId);
    
    if (!userState) {
      userState = this.stateManager.createUserState(userId, chatId);
      await this.userStateRepo.saveUserState(userState);
    }

    await this.renderer.render(ctx, userId, PageType.HOME);
  }

  async handleHelp(ctx: Context) {
    const userId = ctx.from!.id.toString();
    const userState = this.stateManager.getUserState(userId);

    if (!userState) {
      await ctx.reply('Iltimos, avval /start buyrug\'ini bering.');
      return;
    }

    let helpText = '❓ <b>Yordam</b>\n\n';
    helpText += '<b>Mavjud buyruqlar:</b>\n\n';
    helpText += '/start - Botni ishga tushirish\n';
    helpText += '/help - Bu yordam xabari\n';
    helpText += '/home - Bosh sahifaga qaytish\n';
    helpText += '/back - Orqaga qaytish\n';
    helpText += '/apply - O\'zgarishlarni saqlash\n';
    helpText += '/discard - O\'zgarishlarni bekor qilish\n';
    helpText += '/restart - Botni qayta ishga tushirish\n';
    helpText += '/end - Sessiyani yakunlash\n';
    helpText += '/ai - (Kelajakda) AI yordamchi\n\n';
    helpText += '<b>Navigation:</b>\n';
    helpText += '• Inline tugmalar orqali sahifalar o\'rtasida harakatlanish\n';
    helpText += '• Reply keyboard\'dagi "⬅️ Orqaga" tugmasi\n\n';
    helpText += '<b>Xavfsizlik:</b>\n';
    helpText += '• O\'zgarishlar avtomatik saqlanmaydi\n';
    helpText += '• Apply tugmasi bilan tasdiqlash kerak\n';
    helpText += '• Discard bilan bekor qilish mumkin';

    await ctx.reply(helpText, { parse_mode: 'HTML' });
  }

  async handleHome(ctx: Context) {
    const userId = ctx.from!.id.toString();
    const hasChanges = this.stateManager.hasUnsavedChanges(userId);

    if (hasChanges) {
      await this.showUnsavedChangesAlert(ctx, userId, 'home');
      return;
    }

    this.stateManager.getUserState(userId)?.navigation.reset(PageType.HOME);
    await this.renderer.render(ctx, userId, PageType.HOME);
  }

  async handleBack(ctx: Context) {
    const userId = ctx.from!.id.toString();
    const userState = this.stateManager.getUserState(userId);

    if (!userState || !userState.navigation.canGoBack()) {
      await ctx.reply('Orqaga qaytish imkoni yo\'q.');
      return;
    }

    userState.navigation.pop();
    const currentPage = userState.navigation.getCurrentPage();
    
    if (currentPage) {
      await this.renderer.render(ctx, userId, currentPage.type);
    }
  }

  async handleRestart(ctx: Context) {
    const userId = ctx.from!.id.toString();
    const hasChanges = this.stateManager.hasUnsavedChanges(userId);

    if (hasChanges) {
      await this.showUnsavedChangesAlert(ctx, userId, 'restart');
      return;
    }

    await this.userStateRepo.deleteUserState(userId);
    this.stateManager.deleteUserState(userId);

    await ctx.reply('✅ Bot qayta ishga tushirildi. /start buyrug\'ini bering.');
  }

  async handleEnd(ctx: Context) {
    const userId = ctx.from!.id.toString();
    const hasChanges = this.stateManager.hasUnsavedChanges(userId);

    if (hasChanges) {
      await this.showUnsavedChangesAlert(ctx, userId, 'end');
      return;
    }

    await this.userStateRepo.deleteUserState(userId);
    this.stateManager.deleteUserState(userId);

    await ctx.reply('👋 Sessiya yakunlandi. Qayta boshlash uchun /start buyrug\'ini bering.');
  }

  async handleApply(ctx: Context) {
    const userId = ctx.from!.id.toString();
    const userState = this.stateManager.getUserState(userId);

    if (!userState) {
      await ctx.reply('Iltimos, avval /start buyrug\'ini bering.');
      return;
    }

    const hasChanges = this.stateManager.hasUnsavedChanges(userId);
    if (!hasChanges) {
      await ctx.reply('❌ Saqlash uchun o\'zgarishlar yo\'q.');
      return;
    }

    userState.navigation.push(PageType.APPLY_CHANGES);
    await this.renderer.render(ctx, userId, PageType.APPLY_CHANGES);
  }

  async handleDiscard(ctx: Context) {
    const userId = ctx.from!.id.toString();
    const hasChanges = this.stateManager.hasUnsavedChanges(userId);

    if (!hasChanges) {
      await ctx.reply('❌ Bekor qilish uchun o\'zgarishlar yo\'q.');
      return;
    }

    const keyboard = {
      inline_keyboard: [
        [
          { text: '✅ Ha, bekor qilish', callback_data: 'action:confirm_discard' },
          { text: '❌ Yo\'q', callback_data: 'action:cancel_discard' },
        ],
      ],
    };

    await ctx.reply(
      '⚠️ Barcha o\'zgarishlarni bekor qilmoqchimisiz?',
      { reply_markup: keyboard }
    );
  }

  async handleAI(ctx: Context) {
    await ctx.reply(
      '🤖 AI yordamchi hozircha ishlab chiqilmoqda.\n\n' +
      'Kelajakda siz bu yerda:\n' +
      '• Konfiguratsiyalar bo\'yicha savol berishingiz\n' +
      '• Tavsiyalar olishingiz\n' +
      '• Xato tuzatishda yordam olishingiz mumkin bo\'ladi.'
    );
  }

  private async showUnsavedChangesAlert(ctx: Context, userId: string, action: string) {
    const userState = this.stateManager.getUserState(userId);
    const dirtyCount = Object.keys(userState!.dirtyFields).length;

    const keyboard = {
      inline_keyboard: [
        [{ text: '✅ O\'zgarishlarni saqlash', callback_data: 'action:apply_changes' }],
        [{ text: `❌ Bekor qilish va ${action}`, callback_data: `action:force_${action}` }],
        [{ text: '🔙 Bekor qilish', callback_data: 'action:cancel' }],
      ],
    };

    await ctx.reply(
      `⚠️ <b>Diqqat!</b>\n\n` +
      `Sizda ${dirtyCount} ta saqlanmagan o'zgarish mavjud.\n\n` +
      `Davom etishdan oldin o'zgarishlarni saqlashni yoki bekor qilishni tanlang.`,
      { parse_mode: 'HTML', reply_markup: keyboard }
    );
  }
}

