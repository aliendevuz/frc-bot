// src/data/repositories/ConfigRepository.ts
import { DynamoDBClient } from '../datasources/DynamoDBClient';
import { FirebaseClient } from '../datasources/FirebaseClient';
import { ConfigItem, ConfigValueType } from '../models/ConfigItem';

const CONFIG_MODELS_TABLE = process.env.CONFIG_MODELS_TABLE || 'config_models';

export class ConfigRepository {
  constructor(
    private db: DynamoDBClient,
    private firebase: FirebaseClient
  ) {}

  async getAllConfigs(): Promise<ConfigItem[]> {
    const items = await this.db.query(
      CONFIG_MODELS_TABLE,
      'PK = :pk',
      { ':pk': 'CONFIGS' }
    );

    return items.map(item => ({
      key: item.configKey,
      type: item.type as ConfigValueType,
      value: this.parseValue(item.value, item.type),
      description: item.description,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));
  }

  async getConfig(key: string): Promise<ConfigItem | null> {
    const item = await this.db.get(CONFIG_MODELS_TABLE, {
      PK: 'CONFIGS',
      SK: `CONFIG#${key}`,
    });

    if (!item) return null;

    return {
      key: item.configKey,
      type: item.type as ConfigValueType,
      value: this.parseValue(item.value, item.type),
      description: item.description,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  async createConfig(config: Omit<ConfigItem, 'createdAt' | 'updatedAt'>): Promise<void> {
    const now = Date.now();
    await this.db.put(CONFIG_MODELS_TABLE, {
      PK: 'CONFIGS',
      SK: `CONFIG#${config.key}`,
      configKey: config.key,
      type: config.type,
      value: this.serializeValue(config.value, config.type),
      description: config.description,
      createdAt: now,
      updatedAt: now,
    });
  }

  async updateConfig(key: string, value: any): Promise<void> {
    const config = await this.getConfig(key);
    if (!config) throw new Error(`Config ${key} not found`);

    await this.db.update(
      CONFIG_MODELS_TABLE,
      { PK: 'CONFIGS', SK: `CONFIG#${key}` },
      'SET #value = :value, updatedAt = :updatedAt',
      {
        ':value': this.serializeValue(value, config.type),
        ':updatedAt': Date.now(),
      }
    );
  }

  async deleteConfig(key: string): Promise<void> {
    await this.db.delete(CONFIG_MODELS_TABLE, {
      PK: 'CONFIGS',
      SK: `CONFIG#${key}`,
    });
  }

  async syncFromFirebase(): Promise<void> {
    const params = await this.firebase.getAllParameters();
    
    for (const [key, param] of Object.entries(params)) {
      const value = (param as any).defaultValue?.value;
      const type = this.detectType(value);
      
      const existingConfig = await this.getConfig(key);
      if (!existingConfig) {
        await this.createConfig({
          key,
          type,
          value: this.parseValue(value, type),
        });
      }
    }
  }

  async applyToFirebase(configs: Record<string, any>): Promise<void> {
    for (const [key, value] of Object.entries(configs)) {
      const config = await this.getConfig(key);
      if (config) {
        await this.firebase.setParameter(key, value, config.type);
      }
    }
  }

  private detectType(value: any): ConfigValueType {
    if (typeof value === 'boolean') return ConfigValueType.BOOLEAN;
    if (typeof value === 'number') return ConfigValueType.NUMBER;
    try {
      JSON.parse(value);
      return ConfigValueType.JSON;
    } catch {
      return ConfigValueType.STRING;
    }
  }

  private parseValue(value: any, type: ConfigValueType): any {
    switch (type) {
      case ConfigValueType.BOOLEAN:
        return value === 'true' || value === true;
      case ConfigValueType.NUMBER:
        return Number(value);
      case ConfigValueType.JSON:
        return typeof value === 'string' ? JSON.parse(value) : value;
      default:
        return String(value);
    }
  }

  private serializeValue(value: any, type: ConfigValueType): string {
    switch (type) {
      case ConfigValueType.JSON:
        return JSON.stringify(value);
      default:
        return String(value);
    }
  }
}