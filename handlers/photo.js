import axios from 'axios';
import { Markup } from 'telegraf';
import { AstrometryService } from '../services/astrometry.js';
import { getUserLanguage, getMessage } from '../utils/language.js';
import { Logger } from '../utils/logger.js';

function getStatusText(lang, status) {
    const statusMap = {
        en: {
            queued: 'queued',
            started: 'processing started', 
            processing: 'analyzing image',
            calibrated: 'calibrated'
        },
        ru: {
            queued: 'в очереди',
            started: 'начата обработка',
            processing: 'анализ изображения', 
            calibrated: 'калибровано'
        }
    };
    
    return statusMap[lang]?.[status] || status;
}

function buildReportText(lang, calibrationResults, objectsInfo, starsInfo) {
    let reportText = getMessage(lang, 'results');

    if (calibrationResults) {
        reportText += getMessage(lang, 'coordinates');
        reportText += getMessage(lang, 'ra', calibrationResults.ra ? calibrationResults.ra.toFixed(2) : 'N/A');
        reportText += getMessage(lang, 'dec', calibrationResults.dec ? calibrationResults.dec.toFixed(2) : 'N/A');
        reportText += getMessage(lang, 'scale', calibrationResults.pixscale ? calibrationResults.pixscale.toFixed(2) : 'N/A');
        reportText += getMessage(lang, 'orientation', calibrationResults.orientation ? calibrationResults.orientation.toFixed(1) : 'N/A');
    }

    if (objectsInfo && objectsInfo.length > 0) {
        reportText += getMessage(lang, 'objectsFound', objectsInfo.length);
        
        objectsInfo.forEach((obj, index) => {
            reportText += `\n${index + 1}. **${obj || getMessage(lang, 'objectUnknown')}**\n`;
            
        });

        if (objectsInfo.length > 15) {
            reportText += getMessage(lang, 'moreObjects', objectsInfo.objects.length - 15);
        }
    } else {
        reportText += getMessage(lang, 'noObjects');
    }

    if (starsInfo?.annotations) {
        reportText += getMessage(lang, 'starsFound', starsInfo.annotations.length);
    }

    return reportText;
}

export function setupPhotoHandlers(bot) {
    bot.on('photo', async (ctx) => {
        const lang = getUserLanguage(ctx);
        const userId = ctx.from.id;
        const userName = ctx.from.username || `${ctx.from.first_name} ${ctx.from.last_name || ''}`;
        
        Logger.info('Photo received for processing', { userId, userName });

        try {
            await ctx.reply(getMessage(lang, 'processing'));

            const photo = ctx.message.photo[ctx.message.photo.length - 1];
            const fileId = photo.file_id;
            const fileUrl = await ctx.telegram.getFileLink(fileId);

            Logger.debug('Photo file info', { fileId, fileUrl: fileUrl.href });

            const response = await axios({
                method: 'GET',
                url: fileUrl.href,
                responseType: 'arraybuffer'
            });

            const imageBuffer = Buffer.from(response.data, 'binary');
            Logger.info('Photo downloaded', { size: imageBuffer.length });

            const uploadResult = await AstrometryService.uploadImage(imageBuffer, 'sky_photo.jpg');
            
            if (uploadResult.status === 'success') {
                const subId = uploadResult.subid;
                
                Logger.info('Image uploaded to astrometry', { subId, userId });
                await ctx.reply(getMessage(lang, 'uploaded'));

                const calibrationResult = await AstrometryService.waitForCalibration(
                    subId, 
                    (minutes, status) => {
                        const statusText = getStatusText(lang, status);
                        Logger.debug('Calibration progress', { subId, minutes, status, userId });
                        ctx.reply(getMessage(lang, 'calibrating', minutes) + ` (${statusText})`);
                    }
                );

                if (!calibrationResult.success) {
                    if (calibrationResult.error === 'timeout') {
                        await ctx.reply(getMessage(lang, 'errors.timeout'));
                    } else {
                        await ctx.reply(getMessage(lang, 'errors.calibration'));
                    }
                    return;
                }

                const jobId = calibrationResult.jobId;
                Logger.info('Calibration successful', { jobId, userId });

                await ctx.reply(getMessage(lang, 'calibrationSuccess'));

                const [calibrationResults, objectsInfo, starsInfo] = await Promise.all([
                    AstrometryService.getCalibrationResults(jobId),
                    AstrometryService.getObjectsInfo(jobId),
                    AstrometryService.getStarsInfo(jobId)
                ]);

                Logger.info('All data retrieved successfully', { 
                    jobId, 
                    objectsCount: objectsInfo?.objects?.length || 0,
                    starsCount: starsInfo?.annotations?.length || 0,
                    userId 
                });

                await ctx.reply(getMessage(lang, 'creatingAnnotations'));
                
                try {
                    const annotationsImageUrl = await AstrometryService.getAnnotationsImage(jobId);
                    
                    if (annotationsImageUrl) {
                        
                        await ctx.reply(annotationsImageUrl);
                    }
                } catch (error) {
                    Logger.error('Failed to get annotated image', { jobId, error, userId });
                    await ctx.reply(lang === 'ru' 
                        ? '⚠️ Не удалось загрузить изображение с разметкой, но вот информация об объектах:' 
                        : '⚠️ Could not load annotated image, but here is object information:'
                    );
                }

                const reportText = buildReportText(lang, calibrationResults, objectsInfo, starsInfo);

                const analyzeButtonText = getMessage(lang, 'analyzeAnother');
                const changeLangText = lang === 'ru' ? '🌐 Сменить язык' : '🌐 Change language';
                
                await ctx.reply(reportText, { 
                    parse_mode: 'Markdown',
                    ...Markup.inlineKeyboard([
                        [Markup.button.callback(analyzeButtonText, 'analyze_another')],
                        [Markup.button.callback(changeLangText, 'change_language_results')]
                    ])
                });

                Logger.info('Analysis completed successfully', { jobId, userId });

            } else {
                Logger.error('Upload failed', { uploadResult, userId });
                await ctx.reply(getMessage(lang, 'errors.upload'));
            }

        } catch (error) {
            Logger.error('Photo processing failed', { userId, error });
            await ctx.reply(getMessage(lang, 'errors.general'));
        }
    });

    bot.action('change_language_results', (ctx) => {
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
