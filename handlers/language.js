import { Markup } from 'telegraf';
import { messages, setUserLanguage, getUserLanguage, getMessage } from '../utils/language.js';

export function setupLanguageHandlers(bot) {
    bot.command('language', (ctx) => {
        const currentLang = getUserLanguage(ctx);
        const text = currentLang === 'ru' 
            ? 'Выберите язык:'
            : 'Choose language:';
            
        ctx.reply(text, Markup.inlineKeyboard([
            [Markup.button.callback('🇺🇸 English', 'set_lang_en')],
            [Markup.button.callback('🇷🇺 Русский', 'set_lang_ru')]
        ]));
    });

    bot.action('set_lang_en', async (ctx) => {
        const userId = ctx.from.id;
        setUserLanguage(userId, 'en');
        
        await ctx.deleteMessage();
        await ctx.reply(messages.en.welcome);
        
        ctx.answerCbQuery('Language changed to English 🇺🇸');
    });

    bot.action('set_lang_ru', async (ctx) => {
        const userId = ctx.from.id;
        setUserLanguage(userId, 'ru'); 
        
        await ctx.deleteMessage();
        await ctx.reply(messages.ru.welcome);
        
        ctx.answerCbQuery('Язык изменен на Русский 🇷🇺');
    });
}
