// src/index.ts
import { BotApp } from './bot';

async function main() {
  console.log('🚀 Starting Firebase Remote Config Bot...');
  
  const app = new BotApp();
  await app.start();
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});