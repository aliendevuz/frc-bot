// scripts/setup-dynamodb.ts
import { 
  DynamoDBClient, 
  CreateTableCommand, 
  ListTablesCommand,
  DescribeTableCommand 
} from '@aws-sdk/client-dynamodb';
import * as dotenv from 'dotenv';

dotenv.config();

const client = new DynamoDBClient({
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint: process.env.DYNAMODB_ENDPOINT || 'http://localhost:4566',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
  },
});

async function tableExists(tableName: string): Promise<boolean> {
  try {
    const command = new DescribeTableCommand({ TableName: tableName });
    await client.send(command);
    return true;
  } catch (error: any) {
    if (error.name === 'ResourceNotFoundException') {
      return false;
    }
    throw error;
  }
}

async function createUserStatesTable() {
  const tableName = process.env.USER_STATES_TABLE || 'user_states';

  if (await tableExists(tableName)) {
    console.log(`✅ Table ${tableName} already exists`);
    return;
  }

  const command = new CreateTableCommand({
    TableName: tableName,
    KeySchema: [
      { AttributeName: 'PK', KeyType: 'HASH' },  // Partition key: USER#userId
      { AttributeName: 'SK', KeyType: 'RANGE' }, // Sort key: STATE
    ],
    AttributeDefinitions: [
      { AttributeName: 'PK', AttributeType: 'S' },
      { AttributeName: 'SK', AttributeType: 'S' },
    ],
    BillingMode: 'PAY_PER_REQUEST', // On-demand billing
  });

  await client.send(command);
  console.log(`✅ Created table: ${tableName}`);
}

async function createConfigModelsTable() {
  const tableName = process.env.CONFIG_MODELS_TABLE || 'config_models';

  if (await tableExists(tableName)) {
    console.log(`✅ Table ${tableName} already exists`);
    return;
  }

  const command = new CreateTableCommand({
    TableName: tableName,
    KeySchema: [
      { AttributeName: 'PK', KeyType: 'HASH' },  // Partition key: CONFIGS
      { AttributeName: 'SK', KeyType: 'RANGE' }, // Sort key: CONFIG#configKey
    ],
    AttributeDefinitions: [
      { AttributeName: 'PK', AttributeType: 'S' },
      { AttributeName: 'SK', AttributeType: 'S' },
    ],
    BillingMode: 'PAY_PER_REQUEST',
  });

  await client.send(command);
  console.log(`✅ Created table: ${tableName}`);
}

async function listTables() {
  const command = new ListTablesCommand({});
  const response = await client.send(command);
  console.log('\n📋 DynamoDB Tables:');
  response.TableNames?.forEach((table) => {
    console.log(`  - ${table}`);
  });
}

async function main() {
  console.log('🚀 Setting up DynamoDB tables...\n');

  try {
    await createUserStatesTable();
    await createConfigModelsTable();
    await listTables();

    console.log('\n✅ DynamoDB setup completed successfully!');
    console.log('\n📝 Table Structure:');
    console.log('\n1. user_states:');
    console.log('   PK: USER#<userId>');
    console.log('   SK: STATE');
    console.log('   Attributes: stack, workingCopy, appliedCopy, dirtyFields, messageId, chatId, updatedAt');
    
    console.log('\n2. config_models:');
    console.log('   PK: CONFIGS');
    console.log('   SK: CONFIG#<configKey>');
    console.log('   Attributes: configKey, type, value, description, createdAt, updatedAt');
    
    console.log('\n💡 Usage:');
    console.log('   npm run dev   - Start bot in development mode');
    console.log('   npm run build - Build for production');
    console.log('   npm start     - Start production build');

  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
}

main();
