// src/data/models/ConfigItem.ts
export enum ConfigValueType {
  STRING = 'STRING',
  NUMBER = 'NUMBER',
  BOOLEAN = 'BOOLEAN',
  JSON = 'JSON',
}

export interface ConfigItem {
  key: string;
  type: ConfigValueType;
  value: any;
  description?: string;
  createdAt: number;
  updatedAt: number;
}

export interface WorkingCopyItem extends ConfigItem {
  isDirty: boolean;
  originalValue?: any;
}

