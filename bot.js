import { Telegraf } from 'telegraf';
import { config } from './config.js';
import { setupStartHandlers } from './handlers/start.js';
import { setupLanguageHandlers } from './handlers/language.js';
import { setupPhotoHandlers } from './handlers/photo.js';

const bot = new Telegraf(config.TELEGRAM_BOT_TOKEN);

setupStartHandlers(bot);
setupLanguageHandlers(bot);
setupPhotoHandlers(bot);

bot.catch((err, ctx) => {
    console.error(`Error for ${ctx.updateType}:`, err);
    const lang = ctx.from?.language_code === 'ru' ? 'ru' : 'en';
    const errorMessage = lang === 'ru' 
        ? '❌ Произошла непредвиденная ошибка. Попробуйте еще раз.'
        : '❌ An unexpected error occurred. Please try again.';
    ctx.reply(errorMessage);
});

bot.launch().then(() => {
    console.log('🤖 Bot started!');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
