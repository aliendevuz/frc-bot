// src/bot.ts
import { Telegraf } from 'telegraf';
import { config } from './config/env';
import { StateManager } from './core/StateManager';
import { DynamoDBClient } from './data/datasources/DynamoDBClient';
import { FirebaseClient } from './data/datasources/FirebaseClient';
import { UserStateRepository } from './data/repositories/UserStateRepository';
import { ConfigRepository } from './data/repositories/ConfigRepository';
import { HomeViewModel } from './presentation/viewmodels/HomeViewModel';
import { ConfigListViewModel } from './presentation/viewmodels/ConfigListViewModel';
import { ConfigDetailViewModel } from './presentation/viewmodels/ConfigDetailViewModel';
import { CreateConfigViewModel } from './presentation/viewmodels/CreateConfigViewModel';
import { BotRenderer } from './ui/BotRenderer';
import { KeyboardBuilder } from './ui/KeyboardBuilder';
import { CommandHandler } from './handlers/CommandHandler';
import { CallbackHandler } from './handlers/CallbackHandler';
import { TextHandler } from './handlers/TextHandler';
import { ErrorLogger } from './services/ErrorLogger';

export class BotApp {
  private bot: Telegraf;
  private stateManager: StateManager;
  private errorLogger: ErrorLogger;

  // Data layer
  private dbClient: DynamoDBClient;
  private firebaseClient: FirebaseClient;
  private userStateRepo: UserStateRepository;
  private configRepo: ConfigRepository;

  // Presentation layer
  private homeVM: HomeViewModel;
  private configListVM: ConfigListViewModel;
  private configDetailVM: ConfigDetailViewModel;
  private createConfigVM: CreateConfigViewModel;

  // UI layer
  private renderer: BotRenderer;
  private keyboardBuilder: KeyboardBuilder;

  // Handlers
  private commandHandler: CommandHandler;
  private callbackHandler: CallbackHandler;
  private textHandler: TextHandler;

  constructor() {
    this.bot = new Telegraf(config.botToken);
    this.stateManager = new StateManager();
    this.errorLogger = new ErrorLogger();

    // Initialize data layer
    this.dbClient = new DynamoDBClient();
    this.firebaseClient = new FirebaseClient();
    this.userStateRepo = new UserStateRepository(this.dbClient);
    this.configRepo = new ConfigRepository(this.dbClient, this.firebaseClient);

    // Initialize presentation layer
    this.homeVM = new HomeViewModel(this.stateManager);
    this.configListVM = new ConfigListViewModel(this.stateManager, this.configRepo);
    this.configDetailVM = new ConfigDetailViewModel(this.stateManager, this.configRepo);
    this.createConfigVM = new CreateConfigViewModel(this.stateManager);

    // Initialize UI layer
    this.keyboardBuilder = new KeyboardBuilder();
    this.renderer = new BotRenderer(
      this.stateManager,
      this.homeVM,
      this.configListVM,
      this.configDetailVM,
      this.createConfigVM,
      this.keyboardBuilder
    );

    // Initialize handlers
    this.commandHandler = new CommandHandler(
      this.stateManager,
      this.renderer,
      this.userStateRepo
    );

    this.callbackHandler = new CallbackHandler(
      this.stateManager,
      this.renderer,
      this.configRepo,
      this.userStateRepo
    );

    this.textHandler = new TextHandler(
      this.stateManager,
      this.renderer,
      this.configRepo,
      this.userStateRepo
    );

    this.setupMiddleware();
    this.setupHandlers();
    this.setupErrorHandling();
  }

  private setupMiddleware() {
    // Global error catching middleware
    this.bot.use(async (ctx, next) => {
      try {
        await next();
      } catch (error) {
        console.error('Bot error:', error);
        await this.errorLogger.logError(error as Error, {
          update: ctx.update,
          user: ctx.from,
        });

        await ctx.reply(
          '❌ Xatolik yuz berdi. Admin xabardor qilindi.',
          { parse_mode: 'HTML' }
        );
      }
    });

    // User identification middleware
    this.bot.use(async (ctx, next) => {
      if (ctx.from) {
        console.log(`User ${ctx.from.id} (${ctx.from.username || 'no username'})`);
      }
      await next();
    });
  }

  private setupHandlers() {
    // Command handlers
    this.bot.command('start', (ctx) => this.commandHandler.handleStart(ctx));
    this.bot.command('help', (ctx) => this.commandHandler.handleHelp(ctx));
    this.bot.command('home', (ctx) => this.commandHandler.handleHome(ctx));
    this.bot.command('back', (ctx) => this.commandHandler.handleBack(ctx));
    this.bot.command('restart', (ctx) => this.commandHandler.handleRestart(ctx));
    this.bot.command('end', (ctx) => this.commandHandler.handleEnd(ctx));
    this.bot.command('apply', (ctx) => this.commandHandler.handleApply(ctx));
    this.bot.command('discard', (ctx) => this.commandHandler.handleDiscard(ctx));
    this.bot.command('ai', (ctx) => this.commandHandler.handleAI(ctx));

    // Callback query handler
    this.bot.on('callback_query', (ctx) => this.callbackHandler.handleCallback(ctx));

    // Text message handler
    this.bot.on('text', (ctx) => this.textHandler.handleText(ctx));
  }

  private setupErrorHandling() {
    // Handle bot errors
    this.bot.catch(async (error, ctx) => {
      console.error('Bot catch error:', error);
      await this.errorLogger.logError(error as Error, {
        update: ctx.update,
      });
    });

    // Handle process errors
    process.on('unhandledRejection', async (reason, promise) => {
      console.error('Unhandled Rejection at:', promise, 'reason:', reason);
      await this.errorLogger.logError(
        new Error(`Unhandled Rejection: ${reason}`),
        { promise }
      );
    });

    process.on('uncaughtException', async (error) => {
      console.error('Uncaught Exception:', error);
      await this.errorLogger.logError(error, { type: 'uncaughtException' });
      process.exit(1);
    });
  }

  async start() {
    try {
      // Sync configs from Firebase on startup
      console.log('🔄 Syncing configs from Firebase...');
      await this.configRepo.syncFromFirebase();
      console.log('✅ Configs synced');

      // Start polling
      await this.bot.launch();
      console.log('✅ Bot started successfully');
      await this.errorLogger.logInfo('Bot started successfully');

      // Graceful shutdown
      process.once('SIGINT', () => this.stop('SIGINT'));
      process.once('SIGTERM', () => this.stop('SIGTERM'));
    } catch (error) {
      console.error('Failed to start bot:', error);
      await this.errorLogger.logError(error as Error, { stage: 'startup' });
      process.exit(1);
    }
  }

  async stop(signal: string) {
    console.log(`\n🛑 ${signal} received, stopping bot...`);
    await this.errorLogger.logWarning(`Bot stopping: ${signal}`);
    this.bot.stop(signal);
    console.log('✅ Bot stopped');
    process.exit(0);
  }
}
