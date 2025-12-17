// src/presentation/viewmodels/ConfigListViewModel.ts
import { BaseViewModel, RenderData } from './BaseViewModel';
import { ConfigRepository } from '../../data/repositories/ConfigRepository';
// import { PageType } from '../../core/types';

export class ConfigListViewModel extends BaseViewModel {
  private readonly PAGE_SIZE = 5;

  constructor(
    stateManager: any,
    private configRepo: ConfigRepository
  ) {
    super(stateManager);
  }

  async render(userId: string, page: number = 0): Promise<RenderData> {
    const configs = await this.configRepo.getAllConfigs();
    const userState = this.getUserState(userId);
    
    const totalPages = Math.ceil(configs.length / this.PAGE_SIZE);
    const startIdx = page * this.PAGE_SIZE;
    const endIdx = startIdx + this.PAGE_SIZE;
    const currentPageConfigs = configs.slice(startIdx, endIdx);

    let text = '⚙️ <b>Konfiguratsiyalar ro\'yxati</b>\n\n';
    text += `Jami: ${configs.length} ta konfiguratsiya\n`;
    text += `Sahifa: ${page + 1}/${totalPages}\n\n`;

    if (currentPageConfigs.length === 0) {
      text += '<i>Hech qanday konfiguratsiya topilmadi.</i>\n\n';
      text += 'Yangi konfiguratsiya qo\'shish uchun pastdagi tugmani bosing.';
    }

    const keyboard: any = { inline_keyboard: [] };

    // Config items
    for (const config of currentPageConfigs) {
      const isDirty = userState?.dirtyFields[config.key];
      const emoji = isDirty ? '🔸' : '▫️';
      const label = `${emoji} ${config.key}`;
      keyboard.inline_keyboard.push([
        { text: label, callback_data: `config:detail:${config.key}` },
      ]);
    }

    // Pagination
    if (totalPages > 1) {
      const paginationRow = [];
      if (page > 0) {
        paginationRow.push({ text: '◀️ Oldingi', callback_data: `config:list:${page - 1}` });
      }
      if (page < totalPages - 1) {
        paginationRow.push({ text: 'Keyingi ▶️', callback_data: `config:list:${page + 1}` });
      }
      keyboard.inline_keyboard.push(paginationRow);
    }

    // Actions
    keyboard.inline_keyboard.push([
      { text: '➕ Yangi qo\'shish', callback_data: 'nav:create_config' },
    ]);

    return { text, keyboard, parseMode: 'HTML' };
  }
}

