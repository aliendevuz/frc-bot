// src/presentation/viewmodels/ConfigDetailViewModel.ts
import { BaseViewModel, RenderData } from './BaseViewModel';
import { ConfigRepository } from '../../data/repositories/ConfigRepository';

export class ConfigDetailViewModel extends BaseViewModel {
  constructor(
    stateManager: any,
    private configRepo: ConfigRepository
  ) {
    super(stateManager);
  }

  async render(userId: string, configKey: string): Promise<RenderData> {
    const config = await this.configRepo.getConfig(configKey);
    if (!config) {
      return {
        text: '❌ Konfiguratsiya topilmadi.',
        keyboard: { inline_keyboard: [] },
      };
    }

    const userState = this.getUserState(userId);
    const workingValue = userState?.workingCopy[configKey] ?? config.value;
    const isDirty = userState?.dirtyFields[configKey] !== undefined;

    let text = `⚙️ <b>${config.key}</b>\n\n`;
    text += `<b>Turi:</b> ${config.type}\n`;
    text += `<b>Qiymati:</b> <code>${this.formatValue(workingValue)}</code>\n\n`;

    if (isDirty) {
      text += `⚠️ <b>O'zgartirilgan</b>\n`;
      text += `Eski qiymat: <code>${this.formatValue(config.value)}</code>\n\n`;
    }

    if (config.description) {
      text += `📝 ${config.description}\n\n`;
    }

    text += `📅 Yaratilgan: ${new Date(config.createdAt).toLocaleString('uz-UZ')}\n`;
    text += `🔄 Yangilangan: ${new Date(config.updatedAt).toLocaleString('uz-UZ')}`;

    const keyboard: any = { inline_keyboard: [] };

    // Edit actions based on type
    if (config.type === 'BOOLEAN') {
      keyboard.inline_keyboard.push([
        { text: workingValue ? '✅ ON' : '❌ OFF', callback_data: `config:toggle:${configKey}` },
      ]);
    } else if (config.type === 'NUMBER') {
      keyboard.inline_keyboard.push([
        { text: '➖ -1', callback_data: `config:decrement:${configKey}` },
        { text: '➕ +1', callback_data: `config:increment:${configKey}` },
      ]);
      keyboard.inline_keyboard.push([
        { text: '✏️ Qiymat kiriting', callback_data: `config:edit_value:${configKey}` },
      ]);
    } else {
      keyboard.inline_keyboard.push([
        { text: '✏️ Tahrirlash', callback_data: `config:edit_value:${configKey}` },
      ]);
    }

    // Danger actions
    if (isDirty) {
      keyboard.inline_keyboard.push([
        { text: '🔄 Qaytarish', callback_data: `config:reset:${configKey}` },
      ]);
    }

    keyboard.inline_keyboard.push([
      { text: '🗑 O\'chirish', callback_data: `config:delete:${configKey}` },
    ]);

    return { text, keyboard, parseMode: 'HTML' };
  }

  private formatValue(value: any): string {
    if (typeof value === 'object') {
      return JSON.stringify(value, null, 2);
    }
    return String(value);
  }
}