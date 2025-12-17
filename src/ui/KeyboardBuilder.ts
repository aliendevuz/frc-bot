// src/ui/KeyboardBuilder.ts
export class KeyboardBuilder {
  buildReplyKeyboard(canGoBack: boolean) {
    const keyboard: string[][] = [];

    if (canGoBack) {
      keyboard.push(['⬅️ Orqaga']);
    }

    return {
      keyboard,
      resize_keyboard: true,
      one_time_keyboard: false,
    };
  }

  buildInlineKeyboard(buttons: Array<Array<{ text: string; callback_data: string }>>) {
    return {
      inline_keyboard: buttons,
    };
  }
}

