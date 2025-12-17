// src/data/repositories/UserStateRepository.ts
import { DynamoDBClient } from '../datasources/DynamoDBClient';
import { NavigationStack } from '../../core/NavigationStack';
import { UserStateData } from '../../core/StateManager';

const USER_STATES_TABLE = process.env.USER_STATES_TABLE || 'user_states';

export class UserStateRepository {
  constructor(private db: DynamoDBClient) {}

  async saveUserState(state: UserStateData): Promise<void> {
    await this.db.put(USER_STATES_TABLE, {
      PK: `USER#${state.userId}`,
      SK: 'STATE',
      stack: state.navigation.serialize().stack,
      workingCopy: state.workingCopy,
      appliedCopy: state.appliedCopy,
      dirtyFields: state.dirtyFields,
      messageId: state.messageId,
      chatId: state.chatId,
      updatedAt: state.updatedAt,
    });
  }

  async getUserState(userId: string): Promise<UserStateData | null> {
    const item = await this.db.get(USER_STATES_TABLE, {
      PK: `USER#${userId}`,
      SK: 'STATE',
    });

    if (!item) return null;

    return {
      userId,
      navigation: NavigationStack.deserialize({
        stack: item.stack,
        currentIndex: item.stack.length - 1,
      }),
      workingCopy: item.workingCopy || {},
      appliedCopy: item.appliedCopy || {},
      dirtyFields: item.dirtyFields || {},
      messageId: item.messageId,
      chatId: item.chatId,
      updatedAt: item.updatedAt,
    };
  }

  async deleteUserState(userId: string): Promise<void> {
    await this.db.delete(USER_STATES_TABLE, {
      PK: `USER#${userId}`,
      SK: 'STATE',
    });
  }

  async updateMessageId(userId: string, messageId: number): Promise<void> {
    await this.db.update(
      USER_STATES_TABLE,
      { PK: `USER#${userId}`, SK: 'STATE' },
      'SET messageId = :messageId',
      { ':messageId': messageId }
    );
  }
}

