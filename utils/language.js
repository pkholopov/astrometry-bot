import { config } from '../config.js';

export const messages = {
    ru: {
        welcome: `🌌 Добро пожаловать в бот для анализа астрономических снимков!

Отправьте мне фотографию звёздного неба, и я:
• Определю координаты и объекты на снимке
• Покажу карту с разметкой от astrometry.net
• Предоставлю детальную информацию об обнаруженных объектах

Просто отправьте фото звёздного неба! 📸`,

        processing: '🔄 Обрабатываю изображение... Это может занять несколько минут.',
        uploaded: '📡 Изображение загружено. Ожидаю калибровки...',
        calibrating: '⏳ Все ещё обрабатываю... Прошло %d минут',
        calibrationSuccess: '✅ Калибровка завершена! Получаю информацию об объектах...',
        creatingAnnotations: '🎨 Получаю изображение с разметкой...',
        
        results: '🌟 **Результаты анализа:**\n\n',
        coordinates: '**Координаты центра:**\n',
        ra: '• Прямое восхождение: %s°\n',
        dec: '• Склонение: %s°\n',
        scale: '• Масштаб: %s arcsec/pixel\n',
        orientation: '• Ориентация: %s°\n\n',
        
        objectsFound: '**Обнаруженные объекты (%d):**\n',
        objectUnknown: 'Неизвестный объект',
        objectCoords: '   Координаты: RA %s°, Dec %s°\n',
        objectType: '   Тип: %s\n',
        moreObjects: '\n... и еще %d объектов',
        noObjects: '❌ Не удалось идентифицировать объекты на изображении.',
        
        starsFound: '\n\n**Обнаружено звёзд:** %d',
        
        analyzeAnother: '🔄 Анализировать другое фото',
        sendNewPhoto: '📸 Отправьте новое фото звёздного неба для анализа!',
        
        help: `📖 **Инструкция по использованию:**

1. 📸 Сделайте фото звёздного неба
2. ➡️ Отправьте фото в этот чат  
3. ⏳ Подождите 2-10 минут обработки
4. 🎯 Получите разметку и информацию об объектах

**Рекомендации для лучших результатов:**
• Используйте фото хорошего качества
• На фото должно быть видно несколько звёзд
• Избегайте сильных засветок и размытий
• Лучше подходят фото с длинной выдержкой

Для начала просто отправьте фото! 🚀`,

        errors: {
            upload: '❌ Ошибка при загрузке изображения на astrometry.net',
            calibration: '❌ Не удалось калибровать изображение. Возможно, на фото недостаточно звёзд или плохое качество.',
            timeout: '❌ Время обработки истекло. Попробуйте другое изображение.',
            general: '❌ Произошла ошибка при обработке изображения. Попробуйте еще раз.'
        }
    },
    en: {
        welcome: `🌌 Welcome to the astronomical image analysis bot!

Send me a photo of the night sky, and I will:
• Identify coordinates and objects in the image
• Show you the annotated map from astrometry.net
• Provide detailed information about detected objects

Just send a photo of the night sky! 📸`,

        processing: '🔄 Processing image... This may take several minutes.',
        uploaded: '📡 Image uploaded. Waiting for calibration...',
        calibrating: '⏳ Still processing... %d minutes passed',
        calibrationSuccess: '✅ Calibration complete! Getting object information...',
        creatingAnnotations: '🎨 Getting annotated image...',
        
        results: '🌟 **Analysis Results:**\n\n',
        coordinates: '**Center coordinates:**\n',
        ra: '• Right Ascension: %s°\n',
        dec: '• Declination: %s°\n',
        scale: '• Scale: %s arcsec/pixel\n',
        orientation: '• Orientation: %s°\n\n',
        
        objectsFound: '**Detected objects (%d):**\n',
        objectUnknown: 'Unknown object',
        objectCoords: '   Coordinates: RA %s°, Dec %s°\n',
        objectType: '   Type: %s\n',
        moreObjects: '\n... and %d more objects',
        noObjects: '❌ Could not identify objects in the image.',
        
        starsFound: '\n\n**Stars detected:** %d',
        
        analyzeAnother: '🔄 Analyze another photo',
        sendNewPhoto: '📸 Send a new night sky photo for analysis!',
        
        help: `📖 **Usage instructions:**

1. 📸 Take a photo of the night sky
2. ➡️ Send the photo to this chat
3. ⏳ Wait 2-10 minutes for processing
4. 🎯 Get annotations and object information

**Recommendations for better results:**
• Use good quality photos
• Several stars should be visible in the photo
• Avoid strong light pollution and blurring
• Long exposure photos work better

Just send a photo to get started! 🚀`,

        errors: {
            upload: '❌ Error uploading image to astrometry.net',
            calibration: '❌ Failed to calibrate the image. Possibly not enough stars or poor quality.',
            timeout: '❌ Processing timeout. Try another image.',
            general: '❌ An error occurred while processing the image. Please try again.'
        }
    }
};

const userPreferences = new Map();

export function getUserLanguage(ctx) {
    const userId = ctx.from?.id;
    if (userId && userPreferences.has(userId)) {
        return userPreferences.get(userId);
    }
    return ctx.from?.language_code === 'ru' ? 'ru' : 'en';
}

export function setUserLanguage(userId, language) {
    if (['ru', 'en'].includes(language)) {
        userPreferences.set(userId, language);
        return true;
    }
    return false;
}

export function getMessage(lang, key, ...params) {
    const message = messages[lang][key];
    if (typeof message === 'string' && params.length > 0) {
        return message.replace(/%[sd]/g, (match) => {
            return params.shift() || match;
        });
    }
    return message;
}
