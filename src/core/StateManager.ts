// src/core/StateManager.ts
import { NavigationStack } from './NavigationStack';
import { Page, PageType } from './types';

export interface UserStateData {
  userId: string;
  navigation: NavigationStack;
  workingCopy: Record<string, any>;
  appliedCopy: Record<string, any>;
  dirtyFields: Record<string, { old: any; new: any }>;
  messageId?: number;
  chatId?: number;
  updatedAt: number;
}

export class StateManager {
  private states: Map<string, UserStateData> = new Map();

  /**
   * Yangi user state yaratadi
   */
  createUserState(userId: string, chatId: number): UserStateData {
    const state: UserStateData = {
      userId,
      navigation: new NavigationStack({ type: PageType.HOME, timestamp: Date.now() }),
      workingCopy: {},
      appliedCopy: {},
      dirtyFields: {},
      chatId,
      updatedAt: Date.now(),
    };
    this.states.set(userId, state);
    return state;
  }

  /**
   * User state'ini oladi
   */
  getUserState(userId: string): UserStateData | null {
    return this.states.get(userId) || null;
  }

  /**
   * User state'ini yangilaydi
   */
  updateUserState(userId: string, updates: Partial<UserStateData>): boolean {
    const state = this.states.get(userId);
    if (!state) {
      return false;
    }
    Object.assign(state, updates, { updatedAt: Date.now() });
    return true;
  }

  /**
   * User state'ini o'chiradi
   */
  deleteUserState(userId: string): boolean {
    return this.states.delete(userId);
  }

  /**
   * Working copy'ga o'zgarish qo'shadi
   */
  updateWorkingCopy(userId: string, configKey: string, newValue: any): boolean {
    const state = this.states.get(userId);
    if (!state) {
      return false;
    }

    const oldValue = state.appliedCopy[configKey];
    state.workingCopy[configKey] = newValue;

    // Dirty fields tracker
    if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
      state.dirtyFields[configKey] = { old: oldValue, new: newValue };
    } else {
      delete state.dirtyFields[configKey];
    }

    state.updatedAt = Date.now();
    return true;
  }

  /**
   * Working copy'ni applied copy bilan almashtiradi (discard changes)
   */
  discardChanges(userId: string): boolean {
    const state = this.states.get(userId);
    if (!state) {
      return false;
    }
    state.workingCopy = { ...state.appliedCopy };
    state.dirtyFields = {};
    state.updatedAt = Date.now();
    return true;
  }

  /**
   * Working copy'ni applied copy'ga commit qiladi
   */
  applyChanges(userId: string): boolean {
    const state = this.states.get(userId);
    if (!state) {
      return false;
    }
    state.appliedCopy = { ...state.workingCopy };
    state.dirtyFields = {};
    state.updatedAt = Date.now();
    return true;
  }

  /**
   * O'zgarishlar borligini tekshiradi
   */
  hasUnsavedChanges(userId: string): boolean {
    const state = this.states.get(userId);
    return state ? Object.keys(state.dirtyFields).length > 0 : false;
  }

  /**
   * Barcha statelarni serialize qiladi
   */
  serializeAll(): Record<string, any> {
    const serialized: Record<string, any> = {};
    this.states.forEach((state, userId) => {
      serialized[userId] = {
        ...state,
        navigation: state.navigation.serialize(),
      };
    });
    return serialized;
  }

  /**
   * State'ni deserialize qiladi
   */
  deserialize(userId: string, data: any): UserStateData {
    const state: UserStateData = {
      ...data,
      navigation: NavigationStack.deserialize(data.navigation),
    };
    this.states.set(userId, state);
    return state;
  }
}