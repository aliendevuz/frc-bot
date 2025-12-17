// src/handlers/CallbackHandler.ts
import { Context } from 'telegraf';
import { StateManager } from '../core/StateManager';
import { PageType } from '../core/types';
import { BotRenderer } from '../ui/BotRenderer';
import { ConfigRepository } from '../data/repositories/ConfigRepository';
import { UserStateRepository } from '../data/repositories/UserStateRepository';

export class CallbackHandler {
  constructor(
    private stateManager: StateManager,
    private renderer: BotRenderer,
    private configRepo: ConfigRepository,
    private userStateRepo: UserStateRepository
  ) {}

  async handleCallback(ctx: Context) {
    if (!ctx.callbackQuery || !('data' in ctx.callbackQuery)) return;

    const data = ctx.callbackQuery.data;
    const userId = ctx.from!.id.toString();

    try {
      if (data.startsWith('nav:')) {
        await this.handleNavigation(ctx, userId, data);
      } else if (data.startsWith('config:')) {
        await this.handleConfigAction(ctx, userId, data);
      } else if (data.startsWith('action:')) {
        await this.handleGlobalAction(ctx, userId, data);
      } else if (data.startsWith('create:')) {
        await this.handleCreateAction(ctx, userId, data);
      }

      await ctx.answerCbQuery();
    } catch (error) {
      console.error('Callback error:', error);
      await ctx.answerCbQuery('❌ Xatolik yuz berdi');
    }
  }

  private async handleNavigation(ctx: Context, userId: string, data: string) {
    const pageMap: Record<string, PageType> = {
      'nav:config_list': PageType.CONFIG_LIST,
      'nav:create_config': PageType.CREATE_CONFIG,
      'nav:help': PageType.HELP,
      'nav:about': PageType.ABOUT,
    };

    const pageType = pageMap[data];
    if (!pageType) return;

    const userState = this.stateManager.getUserState(userId);
    if (userState) {
      userState.navigation.push(pageType);
      await this.renderer.render(ctx, userId, pageType);
    }
  }

  private async handleConfigAction(ctx: Context, userId: string, data: string) {
    const parts = data.split(':');
    const action = parts[1];
    const configKey = parts[2];

    const userState = this.stateManager.getUserState(userId);
    if (!userState) return;

    switch (action) {
        case 'list': {
            const page = parseInt(parts[2] || '0');
            userState.navigation.updateCurrentPageState({ page });
            await this.renderer.render(ctx, userId, PageType.CONFIG_LIST);
            break;
        }

        case 'detail': {
            userState.navigation.push(PageType.CONFIG_DETAIL, { configKey });
            await this.renderer.render(ctx, userId, PageType.CONFIG_DETAIL);
            break;
        }

        case 'toggle': {
            const currentValue = userState.workingCopy[configKey];
            this.stateManager.updateWorkingCopy(userId, configKey, !currentValue);
            await this.userStateRepo.saveUserState(userState);
            await this.renderer.render(ctx, userId, PageType.CONFIG_DETAIL);
            break;
        }

        case 'increment': {
            const incValue = (userState.workingCopy[configKey] || 0) + 1;
            this.stateManager.updateWorkingCopy(userId, configKey, incValue);
            await this.userStateRepo.saveUserState(userState);
            await this.renderer.render(ctx, userId, PageType.CONFIG_DETAIL);
            break;
        }

        case 'decrement': {
            const decValue = (userState.workingCopy[configKey] || 0) - 1;
            this.stateManager.updateWorkingCopy(userId, configKey, decValue);
            await this.userStateRepo.saveUserState(userState);
            await this.renderer.render(ctx, userId, PageType.CONFIG_DETAIL);
            break;
        }

        case 'reset': {
            const originalValue = userState.appliedCopy[configKey];
            this.stateManager.updateWorkingCopy(userId, configKey, originalValue);
            await this.userStateRepo.saveUserState(userState);
            await this.renderer.render(ctx, userId, PageType.CONFIG_DETAIL);
            break;
        }

        case 'delete': {
            const keyboard = {
            inline_keyboard: [
                [
                { text: '✅ Ha, o\'chirish', callback_data: `action:confirm_delete:${configKey}` },
                { text: '❌ Bekor qilish', callback_data: 'action:cancel' },
                ],
            ],
            };
            await ctx.editMessageText(
            `⚠️ <b>${configKey}</b> konfiguratsiyasini o'chirmoqchimisiz?`,
            { parse_mode: 'HTML', reply_markup: keyboard }
            );
            break;
        }

        case 'edit_value': {
            userState.navigation.updateCurrentPageState({ waitingForInput: configKey });
            await ctx.reply(`✏️ <b>${configKey}</b> uchun yangi qiymat kiriting:`, { parse_mode: 'HTML' });
            break;
        }
    }
  }

  private async handleGlobalAction(ctx: Context, userId: string, data: string) {
    const parts = data.split(':');
    const action = parts[1];

    switch (action) {
        case 'apply_changes': {
            await this.applyChanges(ctx, userId);
            break;
        }

        case 'confirm_discard': {
            this.stateManager.discardChanges(userId);
            const userState = this.stateManager.getUserState(userId);
            if (userState) {
            await this.userStateRepo.saveUserState(userState);
            }
            await ctx.editMessageText('✅ O\'zgarishlar bekor qilindi.');
            await this.renderer.render(ctx, userId, PageType.HOME);
            break;
        }

        case 'confirm_delete': {
            const configKey = parts[2];
            await this.configRepo.deleteConfig(configKey);
            await ctx.editMessageText(`✅ <b>${configKey}</b> o'chirildi.`, { parse_mode: 'HTML' });
            await this.renderer.render(ctx, userId, PageType.CONFIG_LIST);
            break;
        }

        case 'cancel': {
            await ctx.deleteMessage();
            break;
        }

        case 'force_home':
        case 'force_restart':
        case 'force_end': {
            this.stateManager.discardChanges(userId);
            await this.executeForceAction(ctx, userId, action);
            break;
        }
    }
  }

  private async handleCreateAction(ctx: Context, userId: string, data: string) {
    const parts = data.split(':');
    const step = parts[1];
    const value = parts[2];

    const userState = this.stateManager.getUserState(userId);
    if (!userState) return;

    const pageState = userState.navigation.getCurrentPage()?.state || {};

    if (step === 'type') {
      pageState.type = value;
      userState.navigation.updateCurrentPageState(pageState);
      await this.renderer.render(ctx, userId, PageType.CREATE_CONFIG);
    } else if (step === 'value') {
      pageState.value = value === 'true' ? true : value === 'false' ? false : value;
      
      await this.configRepo.createConfig({
        key: pageState.name,
        type: pageState.type,
        value: pageState.value,
      });

      await ctx.editMessageText(`✅ <b>${pageState.name}</b> yaratildi!`, { parse_mode: 'HTML' });
      await this.renderer.render(ctx, userId, PageType.CONFIG_LIST);
    }
  }

  private async applyChanges(ctx: Context, userId: string) {
    const userState = this.stateManager.getUserState(userId);
    if (!userState) return;

    const dirtyCount = Object.keys(userState.dirtyFields).length;
    
    try {
      // Apply to Firebase
      await this.configRepo.applyToFirebase(userState.workingCopy);
      
      // Commit locally
      this.stateManager.applyChanges(userId);
      await this.userStateRepo.saveUserState(userState);

      await ctx.editMessageText(
        `✅ <b>Muvaffaqiyatli!</b>\n\n${dirtyCount} ta o'zgarish Firebase'ga yuklandi.`,
        { parse_mode: 'HTML' }
      );

      await this.renderer.render(ctx, userId, PageType.HOME);
    } catch (error) {
      await ctx.editMessageText(
        `❌ <b>Xatolik!</b>\n\nO'zgarishlarni yuklashda muammo yuz berdi.\n\n<code>${error}</code>`,
        { parse_mode: 'HTML' }
      );
    }
  }

  private async executeForceAction(ctx: Context, userId: string, action: string) {
    if (action === 'force_home') {
      this.stateManager.getUserState(userId)?.navigation.reset(PageType.HOME);
      await this.renderer.render(ctx, userId, PageType.HOME);
    } else if (action === 'force_restart') {
      await this.userStateRepo.deleteUserState(userId);
      this.stateManager.deleteUserState(userId);
      await ctx.reply('✅ Bot qayta ishga tushirildi. /start buyrug\'ini bering.');
    } else if (action === 'force_end') {
      await this.userStateRepo.deleteUserState(userId);
      this.stateManager.deleteUserState(userId);
      await ctx.reply('👋 Sessiya yakunlandi.');
    }
  }
}

