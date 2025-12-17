// src/presentation/viewmodels/CreateConfigViewModel.ts
import { BaseViewModel, RenderData } from './BaseViewModel';

export class CreateConfigViewModel extends BaseViewModel {
  async render(userId: string, step: 'name' | 'type' | 'value' = 'name'): Promise<RenderData> {
    const userState = this.getUserState(userId);
    const pageState = userState?.navigation.getCurrentPage()?.state || {};

    let text = '➕ <b>Yangi konfiguratsiya yaratish</b>\n\n';

    if (step === 'name') {
      text += '1️⃣ <b>Konfiguratsiya nomini kiriting:</b>\n';
      text += '<i>Masalan: feature_enable, max_retries</i>';

      return {
        text,
        keyboard: { inline_keyboard: [] },
        parseMode: 'HTML',
      };
    }

    if (step === 'type') {
      text += `✅ Nom: <code>${pageState.name}</code>\n\n`;
      text += '2️⃣ <b>Qiymat turini tanlang:</b>';

      return {
        text,
        keyboard: {
          inline_keyboard: [
            [{ text: '📝 STRING', callback_data: 'create:type:STRING' }],
            [{ text: '🔢 NUMBER', callback_data: 'create:type:NUMBER' }],
            [{ text: '✅ BOOLEAN', callback_data: 'create:type:BOOLEAN' }],
            [{ text: '📦 JSON', callback_data: 'create:type:JSON' }],
          ],
        },
        parseMode: 'HTML',
      };
    }

    if (step === 'value') {
      text += `✅ Nom: <code>${pageState.name}</code>\n`;
      text += `✅ Turi: <b>${pageState.type}</b>\n\n`;
      text += '3️⃣ <b>Qiymatni kiriting:</b>\n';

      if (pageState.type === 'BOOLEAN') {
        return {
          text,
          keyboard: {
            inline_keyboard: [
              [
                { text: '✅ TRUE', callback_data: 'create:value:true' },
                { text: '❌ FALSE', callback_data: 'create:value:false' },
              ],
            ],
          },
          parseMode: 'HTML',
        };
      }

      text += `<i>${this.getValueHint(pageState.type)}</i>`;

      return {
        text,
        keyboard: { inline_keyboard: [] },
        parseMode: 'HTML',
      };
    }

    return { text: 'Invalid step', keyboard: { inline_keyboard: [] } };
  }

  private getValueHint(type: string): string {
    switch (type) {
      case 'NUMBER':
        return 'Masalan: 42, 3.14';
      case 'JSON':
        return 'Masalan: {"key": "value", "count": 5}';
      default:
        return 'Masalan: my_value';
    }
  }
}