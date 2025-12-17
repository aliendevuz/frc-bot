// src/core/NavigationStack.ts
import { Page, PageType } from "./types";
import { NavigationState } from "./types";

export class NavigationStack {
  private stack: Page[] = [];

  constructor(initialPage?: Page) {
    if (initialPage) {
      this.stack = [initialPage];
    }
  }

  /**
   * Push yangi page stackga qo'shadi
   */
  push(pageType: PageType, state?: Record<string, any>): Page {
    const page: Page = {
      type: pageType,
      state,
      timestamp: Date.now(),
    };
    this.stack.push(page);
    return page;
  }

  /**
   * Oxirgi pageni o'chiradi va oldingi pagega qaytadi
   */
  pop(): Page | null {
    if (this.stack.length <= 1) {
      return null; // Cannot pop the root page
    }
    return this.stack.pop() || null;
  }

  /**
   * Joriy pageni yangi page bilan almashtiradi (stack o'lchamini o'zgartirmaydi)
   */
  replace(pageType: PageType, state?: Record<string, any>): Page {
    const page: Page = {
      type: pageType,
      state,
      timestamp: Date.now(),
    };
    
    if (this.stack.length === 0) {
      this.stack.push(page);
    } else {
      this.stack[this.stack.length - 1] = page;
    }
    
    return page;
  }

  /**
   * Butun stackni tozalaydi va yangi root page o'rnatadi
   */
  reset(pageType: PageType, state?: Record<string, any>): Page {
    const page: Page = {
      type: pageType,
      state,
      timestamp: Date.now(),
    };
    this.stack = [page];
    return page;
  }

  /**
   * Orqaga qaytish mumkinligini tekshiradi
   */
  canGoBack(): boolean {
    return this.stack.length > 1;
  }

  /**
   * Joriy pageni qaytaradi
   */
  getCurrentPage(): Page | null {
    return this.stack.length > 0 ? this.stack[this.stack.length - 1] : null;
  }

  /**
   * Butun stackni qaytaradi
   */
  getStack(): Page[] {
    return [...this.stack];
  }

  /**
   * Stack depth ni qaytaradi
   */
  getDepth(): number {
    return this.stack.length;
  }

  /**
   * Ma'lum bir page type stackda borligini tekshiradi
   */
  hasPageInStack(pageType: PageType): boolean {
    return this.stack.some(page => page.type === pageType);
  }

  /**
   * Stackni serialize qiladi (DynamoDB uchun)
   */
  serialize(): NavigationState {
    return {
      stack: this.stack,
      currentIndex: this.stack.length - 1,
    };
  }

  /**
   * Stackni deserialize qiladi (DynamoDB'dan o'qiganda)
   */
  static deserialize(state: NavigationState): NavigationStack {
    const navStack = new NavigationStack();
    navStack.stack = state.stack;
    return navStack;
  }

  /**
   * Stackni ma'lum bir pagegacha pop qiladi
   */
  popTo(pageType: PageType): boolean {
    const index = this.stack.findIndex(page => page.type === pageType);
    if (index === -1 || index === this.stack.length - 1) {
      return false;
    }
    this.stack = this.stack.slice(0, index + 1);
    return true;
  }

  /**
   * Joriy page state'ini yangilaydi
   */
  updateCurrentPageState(newState: Record<string, any>): boolean {
    if (this.stack.length === 0) {
      return false;
    }
    const currentPage = this.stack[this.stack.length - 1];
    currentPage.state = { ...currentPage.state, ...newState };
    return true;
  }
}
