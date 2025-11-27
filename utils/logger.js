export class Logger {
    static info(message, data = null) {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] ℹ️ INFO: ${message}`, data ? JSON.stringify(data, null, 2) : '');
    }

    static error(message, error = null) {
        const timestamp = new Date().toISOString();
        console.error(`[${timestamp}] ❌ ERROR: ${message}`, error ? JSON.stringify({
            message: error.message,
            stack: error.stack,
            response: error.response?.data
        }, null, 2) : '');
    }

    static warn(message, data = null) {
        const timestamp = new Date().toISOString();
        console.warn(`[${timestamp}] ⚠️ WARN: ${message}`, data ? JSON.stringify(data, null, 2) : '');
    }

    static debug(message, data = null) {
        const timestamp = new Date().toISOString();
        console.debug(`[${timestamp}] 🔍 DEBUG: ${message}`, data ? JSON.stringify(data, null, 2) : '');
    }

    static astrometryRequest(method, url, data = null) {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] 🚀 ASTROMETRY REQUEST: ${method.toUpperCase()} ${url}`, data);
    }

    static astrometryResponse(method, url, status, data = null) {
        const timestamp = new Date().toISOString();
        console.log(`[${timestamp}] ✅ ASTROMETRY RESPONSE: ${method.toUpperCase()} ${url} - ${status}`, data);
    }
}
