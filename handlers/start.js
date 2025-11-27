import { Markup } from 'telegraf';
import { getUserLanguage, getMessage } from '../utils/language.js';

export function setupStartHandlers(bot) {
    bot.start((ctx) => {
        const lang = getUserLanguage(ctx);
        const welcomeText = getMessage(lang, 'welcome');
        
        const keyboard = Markup.inlineKeyboard([
            [Markup.button.callback(
                lang === 'ru' ? '🌐 Сменить язык' : '🌐 Change language', 
                'change_language_start'
            )]
        ]);
        
        ctx.reply(welcomeText, keyboard);
    });

    bot.help((ctx) => {
        const lang = getUserLanguage(ctx);
        ctx.reply(getMessage(lang, 'help'), { parse_mode: 'Markdown' });
    });

    bot.action('analyze_another', (ctx) => {
        const lang = getUserLanguage(ctx);
        // ctx.deleteMessage();
        ctx.reply(getMessage(lang, 'sendNewPhoto'));
    });

    bot.action('change_language_start', (ctx) => {
        const currentLang = getUserLanguage(ctx);
        const text = currentLang === 'ru' 
            ? 'Выберите язык:'
            : 'Choose language:';
            
        ctx.editMessageText(text, Markup.inlineKeyboard([
            [Markup.button.callback('🇺🇸 English', 'set_lang_en')],
            [Markup.button.callback('🇷🇺 Русский', 'set_lang_ru')]
        ]));
    });
}
