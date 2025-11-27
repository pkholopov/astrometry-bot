import axios from 'axios';
import FormData from 'form-data';
import { config } from '../config.js';
import { Logger } from '../utils/logger.js';

const astrometryApi = axios.create({
    baseURL: config.ASTROMETRY_BASE_URL,
    headers: {
        'Referer': config.ASTROMETRY_REFERER
    }
});

astrometryApi.interceptors.request.use(
    (request) => {
        Logger.astrometryRequest(
            request.method?.toUpperCase(), 
            request.url, 
            {
                headers: request.headers,
                params: request.params,
                data: request.data instanceof FormData ? '[FormData]' : request.data
            }
        );
        return request;
    },
    (error) => {
        Logger.error('ASTROMETRY REQUEST ERROR', error);
        return Promise.reject(error);
    }
);

astrometryApi.interceptors.response.use(
    (response) => {
        Logger.astrometryResponse(
            response.config.method?.toUpperCase(),
            response.config.url,
            `${response.status} ${response.statusText}`,
            response.data
        );
        return response;
    },
    (error) => {
        Logger.error('ASTROMETRY RESPONSE ERROR', {
            url: error.config?.url,
            method: error.config?.method?.toUpperCase(),
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message
        });
        return Promise.reject(error);
    }
);

export class AstrometryService {
    static async getSession() {
        try {
            Logger.info('Getting session from astrometry.net using POST login');

            const response = await astrometryApi.post('/login', `request-json=%7B%22apikey%22%3A+%22${config.ASTROMETRY_API_KEY}%22%7D` );

            Logger.debug('Login response', response.data);
            
            if (response.data.status === 'success' && response.data.session) {
                Logger.info('Session obtained successfully', { session: response.data.session });
                return response.data.session;
            } else {
                throw new Error(`Failed to get session: ${response.data.message || 'Unknown error'}`);
            }
        } catch (error) {
            Logger.error('Failed to get session', error);
            throw error;
        }
    }


    static async uploadImage(imageBuffer, originalName) {
        try {
            Logger.info('Starting image upload', {
                fileName: originalName,
                fileSize: imageBuffer.length
            });

            const session = await this.getSession();
            Logger.debug('Session obtained', { session });

            const formData = new FormData();
            const requestJson = {
                publicly_visible: 'n',
                allow_commercial_use: 'n',
                session: session
            };

            Logger.debug('Upload request JSON', requestJson);

            formData.append('request-json', JSON.stringify(requestJson));
            formData.append('file', imageBuffer, {
                filename: originalName,
                contentType: 'image/jpeg'
            });

            const uploadResponse = await astrometryApi.post('/upload', formData, {
                headers: {
                    ...formData.getHeaders(),
                    'Referer': config.ASTROMETRY_REFERER
                },
                timeout: 30000
            });

            Logger.info('Image upload response', uploadResponse.data);
            
            if (uploadResponse.data.status === 'success') {
                return uploadResponse.data;
            } else {
                throw new Error(`Upload failed: ${uploadResponse.data.errormsg || uploadResponse.data.message || 'Unknown error'}`);
            }

        } catch (error) {
            Logger.error('Image upload failed', error);
            throw error;
        }
    }

    static async checkCalibrationStatus(subId) {
        try {
            Logger.debug('Checking calibration status', { subId });

            const response = await astrometryApi.get(`/submissions/${subId}`, {
                params: { format: 'json' }
            });

            const status = response.data;
            
            Logger.debug('Calibration status details:', {
                subId,
                jobs: status.jobs,
                jobCalibrations: status.job_calibrations,
                processingStarted: status.processing_started,
                processingFinished: status.processing_finished,
                user: status.user
            });

            return {
                jobs: status.jobs || [],
                jobCalibrations: status.job_calibrations || [],
                processingStarted: status.processing_started,
                processingFinished: status.processing_finished,
                isProcessing: !!status.processing_started && !status.processing_finished,
                isFinished: !!status.processing_finished,
                hasJobs: (status.jobs && status.jobs.length > 0),
                isCalibrated: (status.job_calibrations && status.job_calibrations.length > 0)
            };

        } catch (error) {
            Logger.error('Calibration status check failed', { subId, error });
            throw error;
        }
    }

    static async getObjectsInfo(jobId) {
        try {
            Logger.debug('Getting objects info', { jobId });

            const response = await astrometryApi.get(`/jobs/${jobId}/objects_in_field/`, {
                params: { format: 'json' }
            });            

            Logger.debug('Objects info received', {
                jobId,
                objectsCount: response.data?.objects_in_field?.length || 0
            });

            return response.data?.objects_in_field || [];

        } catch (error) {
            Logger.error('Failed to get objects info', { jobId, error });
            throw error;
        }
    }

    static async getCalibrationResults(jobId) {
        try {
            Logger.debug('Getting calibration results', { jobId });

            const response = await astrometryApi.get(`/jobs/${jobId}/calibration/`, {
                params: { format: 'json' }
            });

            Logger.debug('Calibration results received', {
                jobId,
                ra: response.data.ra,
                dec: response.data.dec,
                pixscale: response.data.pixscale,
                orientation: response.data.orientation
            });

            return response.data;

        } catch (error) {
            Logger.error('Failed to get calibration results', { jobId, error });
            throw error;
        }
    }

    static async getAnnotationsImage(jobId) {
        try {
            Logger.debug('Getting annotations image', { jobId });

            try {
                const response = await astrometryApi.get(`/jobs/${jobId}/annotations/`, {
                    params: { format: 'json' }
                });

                if (response.data && response.data.annotations) {
                    for (const annotation of response.data.annotations) {
                        if (annotation.url && annotation.url.includes('image')) {
                            Logger.debug('Found annotated image URL', { url: annotation.url });
                            return annotation.url;
                        }
                    }
                }
            } catch (error) {
                Logger.warn('Could not get annotations info, using default URL', { jobId, error: error.message });
            }

            const imageUrl = `http://nova.astrometry.net/annotated_display/${jobId}`;
            Logger.debug('Using default annotated image URL', { imageUrl });
            
            return imageUrl;
            
        } catch (error) {
            Logger.error('Failed to get annotations image', { jobId, error });
            throw error;
        }
    }

    static async getStarsInfo(jobId) {
        try {
            Logger.debug('Getting stars info', { jobId });

            const response = await astrometryApi.get(`/jobs/${jobId}/annotations/`, {
                params: { format: 'json' }
            });

            Logger.debug('Stars info received', {
                jobId,
                starsCount: response.data.annotations?.length || 0
            });

            return response.data;

        } catch (error) {
            Logger.error('Failed to get stars info', { jobId, error });
            throw error;
        }
    }

    static async waitForCalibration(subId, onProgress = null) {
        let attempts = 0;
        const maxAttempts = 72; // 12 минут максимум

        Logger.info('Waiting for calibration', { subId, maxAttempts });

        while (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 10000));
            attempts++;
            
            Logger.debug(`Calibration attempt ${attempts}/${maxAttempts}`, { subId });
            
            try {
                const status = await this.checkCalibrationStatus(subId);
                
                if (status.isCalibrated) {
                    const jobId = status.jobs.length > 0 ? status.jobs[0] : this.extractJobIdFromCalibrations(status.jobCalibrations);
                    
                    if (jobId) {
                        Logger.info('🎉 Calibration successful!', { 
                            subId, 
                            jobId,
                            attempts,
                            jobCalibrations: status.jobCalibrations
                        });
                        return { success: true, jobId, status };
                    }
                }
                
                this.logCalibrationStatus(status, attempts, subId);
                
                if (attempts % 6 === 0 && onProgress) {
                    const minutes = attempts / 6;
                    const statusMessage = this.getStatusMessage(status);
                    Logger.debug('Calibration progress update', { 
                        subId, 
                        minutes, 
                        status: statusMessage 
                    });
                    onProgress(minutes, statusMessage);
                }
                
            } catch (error) {
                Logger.warn('Error checking calibration status, retrying', { 
                    subId, 
                    attempt: attempts, 
                    error: error.message 
                });
            }
        }

        Logger.error('⏰ Calibration timeout reached', { subId, attempts });
        return { success: false, error: 'timeout' };
    }

    static extractJobIdFromCalibrations(jobCalibrations) {
        if (!jobCalibrations || jobCalibrations.length === 0) return null;
        
        const firstCalibration = jobCalibrations[0];
        if (Array.isArray(firstCalibration) && firstCalibration.length > 0) {
            return firstCalibration[0];
        }
        
        return firstCalibration;
    }

    static logCalibrationStatus(status, attempt, subId) {
        const statusInfo = {
            subId,
            attempt,
            hasJobs: status.hasJobs,
            isCalibrated: status.isCalibrated,
            isProcessing: status.isProcessing,
            isFinished: status.isFinished,
            jobsCount: status.jobs.length,
            calibrationsCount: status.jobCalibrations.length
        };

        if (status.isCalibrated) {
            Logger.info('✅ Image calibrated', statusInfo);
        } else if (status.hasJobs) {
            Logger.debug('🔄 Jobs running, waiting for calibration', statusInfo);
        } else if (status.isProcessing) {
            Logger.debug('⏳ Processing started, waiting for jobs', statusInfo);
        } else {
            Logger.debug('📋 Queued, not started yet', statusInfo);
        }
    }

    static getStatusMessage(status) {
        if (status.isCalibrated) return 'calibrated';
        if (status.hasJobs) return 'processing';
        if (status.isProcessing) return 'started';
        return 'queued';
    }
}
