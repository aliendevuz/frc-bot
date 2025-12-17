// src/ui/BotRenderer.ts
import { Context } from 'telegraf';
import { StateManager } from '../core/StateManager';
import { PageType } from '../core/types';
import { HomeViewModel } from '../presentation/viewmodels/HomeViewModel';
import { ConfigListViewModel } from '../presentation/viewmodels/ConfigListViewModel';
import { ConfigDetailViewModel } from '../presentation/viewmodels/ConfigDetailViewModel';
import { CreateConfigViewModel } from '../presentation/viewmodels/CreateConfigViewModel';
import { KeyboardBuilder } from './KeyboardBuilder';

export class BotRenderer {
  constructor(
    private stateManager: StateManager,
    private homeVM: HomeViewModel,
    private configListVM: ConfigListViewModel,
    private configDetailVM: ConfigDetailViewModel,
    private createConfigVM: CreateConfigViewModel,
    private keyboardBuilder: KeyboardBuilder
  ) {}

  async render(ctx: Context, userId: string, pageType: PageType) {
    const userState = this.stateManager.getUserState(userId);
    if (!userState) return;

    const currentPage = userState.navigation.getCurrentPage();
    const pageState = currentPage?.state || {};

    let renderData;

    switch (pageType) {
        case PageType.HOME:
            renderData = await this.homeVM.render(userId);
            break;

        case PageType.CONFIG_LIST: {
            const page = pageState.page || 0;
            renderData = await this.configListVM.render(userId, page);
            break;
        }

        case PageType.CONFIG_DETAIL:
            renderData = await this.configDetailVM.render(userId, pageState.configKey);
            break;

        case PageType.CREATE_CONFIG: {
            const step = this.getCreateStep(pageState);
            renderData = await this.createConfigVM.render(userId, step);
            break;
        }

        case PageType.HELP:
            renderData = this.renderHelp();
            break;

        case PageType.ABOUT:
            renderData = this.renderAbout();
            break;

        default:
            renderData = { text: 'Unknown page', keyboard: { inline_keyboard: [] } };
    }

    // Add reply keyboard
    const replyKeyboard = this.keyboardBuilder.buildReplyKeyboard(userState.navigation.canGoBack());

    try {
      if (userState.messageId && ctx.chat) {
        // Edit existing message
        await ctx.telegram.editMessageText(
          ctx.chat.id,
          userState.messageId,
          undefined,
          renderData.text,
          {
            parse_mode: renderData.parseMode || 'HTML',
            reply_markup: renderData.keyboard,
          }
        );
      } else {
        // Send new message
        const sentMessage = await ctx.reply(renderData.text, {
          parse_mode: renderData.parseMode || 'HTML',
          reply_markup: {
            ...renderData.keyboard,
            ...replyKeyboard,
          },
        });

        userState.messageId = sentMessage.message_id;
        await this.stateManager.updateUserState(userId, { messageId: sentMessage.message_id });
      }
    } catch (error) {
      console.error('Render error:', error);
      // If edit fails, send new message
      const sentMessage = await ctx.reply(renderData.text, {
        parse_mode: renderData.parseMode || 'HTML',
        reply_markup: renderData.keyboard,
      });
      userState.messageId = sentMessage.message_id;
    }
  }

  private getCreateStep(pageState: any): 'name' | 'type' | 'value' {
    if (!pageState.name) return 'name';
    if (!pageState.type) return 'type';
    return 'value';
  }

  private renderHelp() {
    let text = '❓ <b>Yordam</b>\n\n';
    text += '<b>Mavjud buyruqlar:</b>\n\n';
    text += '/start - Botni ishga tushirish\n';
    text += '/help - Bu yordam xabari\n';
    text += '/home - Bosh sahifaga qaytish\n';
    text += '/back - Orqaga qaytish\n';
    text += '/apply - O\'zgarishlarni saqlash\n';
    text += '/discard - O\'zgarishlarni bekor qilish\n';
    text += '/restart - Botni qayta ishga tushirish\n';
    text += '/end - Sessiyani yakunlash\n';
    text += '/ai - (Kelajakda) AI yordamchi\n\n';
    text += '<b>Navigation:</b>\n';
    text += '• Inline tugmalar orqali sahifalar o\'rtasida harakatlanish\n';
    text += '• Reply keyboard\'dagi "⬅️ Orqaga" tugmasi\n\n';
    text += '<b>Xavfsizlik:</b>\n';
    text += '• O\'zgarishlar avtomatik saqlanmaydi\n';
    text += '• Apply tugmasi bilan tasdiqlash kerak\n';
    text += '• Discard bilan bekor qilish mumkin';

    return {
      text,
      keyboard: {
        inline_keyboard: [[{ text: '🏠 Bosh sahifa', callback_data: 'nav:home' }]],
      },
      parseMode: 'HTML' as const,
    };
  }

  private renderAbout() {
    let text = 'ℹ️ <b>Bot haqida</b>\n\n';
    text += '<b>Firebase Remote Config Admin Panel</b>\n';
    text += 'Version: 1.0.0\n\n';
    text += '📦 <b>Texnologiyalar:</b>\n';
    text += '• Telegraf.js\n';
    text += '• TypeScript\n';
    text += '• AWS DynamoDB (LocalStack)\n';
    text += '• Firebase Admin SDK\n\n';
    text += '🏗 <b>Arxitektura:</b>\n';
    text += '• MVVM pattern\n';
    text += '• Server-driven UI\n';
    text += '• Navigation Stack\n';
    text += '• Repository pattern\n\n';
    text += '👨‍💻 <b>Developer:</b>\n';
    text += 'Telegram Bot with ❤️';

    return {
      text,
      keyboard: {
        inline_keyboard: [[{ text: '🏠 Bosh sahifa', callback_data: 'nav:home' }]],
      },
      parseMode: 'HTML' as const,
    };
  }
}

