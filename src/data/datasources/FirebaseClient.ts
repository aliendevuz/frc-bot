// src/data/datasources/FirebaseClient.ts
import * as admin from 'firebase-admin';

export class FirebaseClient {
  private app: admin.app.App;

  constructor() {
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
    
    this.app = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  }

  async getRemoteConfig(): Promise<admin.remoteConfig.RemoteConfig> {
    return this.app.remoteConfig();
  }

  async getTemplate(): Promise<admin.remoteConfig.RemoteConfigTemplate> {
    const rc = await this.getRemoteConfig();
    return await rc.getTemplate();
  }

  async updateTemplate(template: admin.remoteConfig.RemoteConfigTemplate): Promise<void> {
    const rc = await this.getRemoteConfig();
    await rc.publishTemplate(template);
  }

  async getParameter(key: string): Promise<any> {
    const template = await this.getTemplate();
    return template.parameters[key];
  }

  async setParameter(key: string, value: any, type: string): Promise<void> {
    const template = await this.getTemplate();
    
    template.parameters[key] = {
      defaultValue: {
        value: type === 'JSON' ? JSON.stringify(value) : String(value),
      },
    };

    await this.updateTemplate(template);
  }

  async deleteParameter(key: string): Promise<void> {
    const template = await this.getTemplate();
    delete template.parameters[key];
    await this.updateTemplate(template);
  }

  async getAllParameters(): Promise<Record<string, any>> {
    const template = await this.getTemplate();
    return template.parameters;
  }
}

