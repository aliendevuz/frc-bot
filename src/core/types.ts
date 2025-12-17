// src/core/types.ts
export enum PageType {
  HOME = 'HOME',
  CONFIG_LIST = 'CONFIG_LIST',
  CONFIG_DETAIL = 'CONFIG_DETAIL',
  CREATE_CONFIG = 'CREATE_CONFIG',
  APPLY_CHANGES = 'APPLY_CHANGES',
  HELP = 'HELP',
  ABOUT = 'ABOUT',
}

export interface Page {
  type: PageType;
  state?: Record<string, any>;
  timestamp: number;
}

export interface NavigationState {
  stack: Page[];
  currentIndex: number;
}
