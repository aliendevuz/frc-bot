// src/presentation/viewmodels/BaseViewModel.ts
import { StateManager, UserStateData } from '../../core/StateManager';
import { PageType } from '../../core/types';

export abstract class BaseViewModel {
  constructor(protected stateManager: StateManager) {}

  protected getUserState(userId: string): UserStateData | null {
    return this.stateManager.getUserState(userId);
  }

  protected navigateTo(userId: string, pageType: PageType, state?: Record<string, any>) {
    const userState = this.getUserState(userId);
    if (userState) {
      userState.navigation.push(pageType, state);
    }
  }

  protected navigateBack(userId: string): boolean {
    const userState = this.getUserState(userId);
    if (userState && userState.navigation.canGoBack()) {
      userState.navigation.pop();
      return true;
    }
    return false;
  }

  protected replacePage(userId: string, pageType: PageType, state?: Record<string, any>) {
    const userState = this.getUserState(userId);
    if (userState) {
      userState.navigation.replace(pageType, state);
    }
  }

  protected resetNavigation(userId: string, pageType: PageType, state?: Record<string, any>) {
    const userState = this.getUserState(userId);
    if (userState) {
      userState.navigation.reset(pageType, state);
    }
  }

  abstract render(userId: string, ...args: any[]): Promise<RenderData>;
}

export interface RenderData {
  text: string;
  keyboard: any;
  parseMode?: 'HTML' | 'Markdown';
}

