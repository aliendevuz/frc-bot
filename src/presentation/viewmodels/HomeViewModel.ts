// src/presentation/viewmodels/HomeViewModel.ts
import { BaseViewModel, RenderData } from './BaseViewModel';
// import { PageType } from '../../core/types';

export class HomeViewModel extends BaseViewModel {
  async render(userId: string): Promise<RenderData> {
    const userState = this.getUserState(userId);
    const hasChanges = this.stateManager.hasUnsavedChanges(userId);

    let text = '🏠 <b>Firebase Remote Config - Admin Panel</b>\n\n';
    text += '📱 Telegram orqali Firebase Remote Config sozlamalarini boshqaring.\n\n';
    text += '<b>Funksiyalar:</b>\n';
    text += '• ⚙️ Konfiguratsiyalarni ko\'rish va tahrirlash\n';
    text += '• ➕ Yangi sozlamalar qo\'shish\n';
    text += '• 🗑 Kerakmaslarini o\'chirish\n';
    text += '• ✅ O\'zgarishlarni Firebase\'ga yuklash\n\n';

    if (hasChanges) {
      const dirtyCount = Object.keys(userState!.dirtyFields).length;
      text += `⚠️ Saqlangan bo'lmagan ${dirtyCount} ta o'zgarish mavjud\n\n`;
    }

    text += 'Boshlash uchun quyidagi tugmalardan birini tanlang:';

    const keyboard = {
      inline_keyboard: [
        [{ text: '📋 Konfiguratsiyalar ro\'yxati', callback_data: 'nav:config_list' }],
        [{ text: '➕ Yangi konfiguratsiya', callback_data: 'nav:create_config' }],
      ],
    };

    if (hasChanges) {
      keyboard.inline_keyboard.push([
        { text: '✅ O\'zgarishlarni saqlash', callback_data: 'action:apply_changes' },
      ]);
      keyboard.inline_keyboard.push([
        { text: '❌ O\'zgarishlarni bekor qilish', callback_data: 'action:discard_changes' },
      ]);
    }

    keyboard.inline_keyboard.push([
      { text: '❓ Yordam', callback_data: 'nav:help' },
      { text: 'ℹ️ Bot haqida', callback_data: 'nav:about' },
    ]);

    return { text, keyboard, parseMode: 'HTML' };
  }
}

