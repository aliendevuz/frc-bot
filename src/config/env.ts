// src/config/env.ts
import * as dotenv from 'dotenv';

dotenv.config();

export const config = {
  botToken: process.env.BOT_TOKEN!,
  devBotToken: process.env.DEV_BOT_TOKEN!,
  devAdminUserId: process.env.DEV_ADMIN_USER_ID!,
  
  firebaseServiceAccount: process.env.FIREBASE_SERVICE_ACCOUNT!,
  
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    endpoint: process.env.DYNAMODB_ENDPOINT || 'http://localhost:4566',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
  
  dynamodb: {
    userStatesTable: process.env.USER_STATES_TABLE || 'user_states',
    configModelsTable: process.env.CONFIG_MODELS_TABLE || 'config_models',
  },
};

// Validate required env vars
const requiredEnvVars = ['BOT_TOKEN', 'DEV_BOT_TOKEN', 'DEV_ADMIN_USER_ID', 'FIREBASE_SERVICE_ACCOUNT'];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
}