// src/services/DiffEngine.ts
export class DiffEngine {
  calculateDiff(
    oldData: Record<string, any>,
    newData: Record<string, any>
  ): Record<string, { old: any; new: any }> {
    const diff: Record<string, { old: any; new: any }> = {};

    // Check changed and new values
    for (const [key, newValue] of Object.entries(newData)) {
      const oldValue = oldData[key];
      if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
        diff[key] = { old: oldValue, new: newValue };
      }
    }

    // Check deleted values
    for (const key of Object.keys(oldData)) {
      if (!(key in newData)) {
        diff[key] = { old: oldData[key], new: undefined };
      }
    }

    return diff;
  }

  formatDiff(diff: Record<string, { old: any; new: any }>): string {
    if (Object.keys(diff).length === 0) {
      return 'O\'zgarishlar yo\'q';
    }

    let text = '';
    for (const [key, change] of Object.entries(diff)) {
      text += `<b>${key}:</b>\n`;
      text += `  Old: <code>${this.formatValue(change.old)}</code>\n`;
      text += `  New: <code>${this.formatValue(change.new)}</code>\n\n`;
    }

    return text;
  }

  private formatValue(value: any): string {
    if (value === undefined) return 'undefined';
    if (value === null) return 'null';
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  }

  applyDiff(
    baseData: Record<string, any>,
    diff: Record<string, { old: any; new: any }>
  ): Record<string, any> {
    const result = { ...baseData };

    for (const [key, change] of Object.entries(diff)) {
      if (change.new === undefined) {
        delete result[key];
      } else {
        result[key] = change.new;
      }
    }

    return result;
  }
}

