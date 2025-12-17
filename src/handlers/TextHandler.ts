// src/handlers/TextHandler.ts
import { Context } from 'telegraf';
import { StateManager } from '../core/StateManager';
import { PageType } from '../core/types';
import { BotRenderer } from '../ui/BotRenderer';
import { ConfigRepository } from '../data/repositories/ConfigRepository';
import { UserStateRepository } from '../data/repositories/UserStateRepository';
import { ConfigValueType } from '../data/models/ConfigItem';

export class TextHandler {
  constructor(
    private stateManager: StateManager,
    private renderer: BotRenderer,
    private configRepo: ConfigRepository,
    private userStateRepo: UserStateRepository
  ) {}

  async handleText(ctx: Context) {
    if (!ctx.message || !('text' in ctx.message)) return;

    const userId = ctx.from!.id.toString();
    const text = ctx.message.text;
    const userState = this.stateManager.getUserState(userId);

    if (!userState) {
      await ctx.reply('Iltimos, avval /start buyrug\'ini bering.');
      return;
    }

    const currentPage = userState.navigation.getCurrentPage();
    if (!currentPage) return;

    // Handle "Back" button from reply keyboard
    if (text === '⬅️ Orqaga') {
      if (userState.navigation.canGoBack()) {
        userState.navigation.pop();
        await this.renderer.render(ctx, userId, userState.navigation.getCurrentPage()!.type);
      }
      return;
    }

    // Handle form inputs
    if (currentPage.type === PageType.CREATE_CONFIG) {
      await this.handleCreateConfigInput(ctx, userId, text, currentPage.state);
    } else if (currentPage.type === PageType.CONFIG_DETAIL) {
      await this.handleConfigDetailInput(ctx, userId, text, currentPage.state);
    }
  }

  private async handleCreateConfigInput(ctx: Context, userId: string, text: string, state: any) {
    const userState = this.stateManager.getUserState(userId);
    if (!userState) return;

    if (!state?.name) {
      // Step 1: Get config name
      state = { name: text };
      userState.navigation.updateCurrentPageState(state);
      await this.renderer.render(ctx, userId, PageType.CREATE_CONFIG);
    } else if (!state?.value) {
      // Step 3: Get value
      const value = this.parseValue(text, state.type);
      
      try {
        await this.configRepo.createConfig({
          key: state.name,
          type: state.type,
          value,
        });

        await ctx.reply(`✅ <b>${state.name}</b> yaratildi!`, { parse_mode: 'HTML' });
        userState.navigation.pop();
        await this.renderer.render(ctx, userId, PageType.CONFIG_LIST);
      } catch (error) {
        await ctx.reply(`❌ Xatolik: ${error}`, { parse_mode: 'HTML' });
      }
    }
  }

  private async handleConfigDetailInput(ctx: Context, userId: string, text: string, state: any) {
    if (!state?.waitingForInput) return;

    const configKey = state.waitingForInput;
    const config = await this.configRepo.getConfig(configKey);
    
    if (!config) {
      await ctx.reply('❌ Konfiguratsiya topilmadi.');
      return;
    }

    try {
      const value = this.parseValue(text, config.type);
      this.stateManager.updateWorkingCopy(userId, configKey, value);
      
      const userState = this.stateManager.getUserState(userId);
      if (userState) {
        await this.userStateRepo.saveUserState(userState);
        delete state.waitingForInput;
        userState.navigation.updateCurrentPageState(state);
      }

      await ctx.reply('✅ Qiymat yangilandi!');
      await this.renderer.render(ctx, userId, PageType.CONFIG_DETAIL);
    } catch (error) {
      await ctx.reply(`❌ Xato qiymat: ${error}`);
    }
  }

  private parseValue(text: string, type: ConfigValueType): any {
    switch (type) {
        case ConfigValueType.NUMBER: {
            const num = Number(text);
            if (isNaN(num)) throw new Error('Noto\'g\'ri raqam');
            return num;
        }
        case ConfigValueType.BOOLEAN:
            return text.toLowerCase() === 'true';
        case ConfigValueType.JSON:
            return JSON.parse(text);
        default:
            return text;
    }
  }
}