/**
 * Logger utility - sends logs to background script and console
 */

const LOG_PREFIX = '[X Profile Country Viewer]';
const DEBUG_FLAG_KEY = 'xpcv:debug';

// Enable verbose logging only when explicitly requested (localStorage xpcv:debug = "true")
const enableVerboseLogging = (() => {
  try {
    return localStorage.getItem(DEBUG_FLAG_KEY) === 'true';
  } catch {
    return false;
  }
})();

/**
 * Send log to background script
 */
function sendLogToBackground(
  level: string,
  message: string,
  data?: unknown,
): void {
  // Skip noisy levels unless verbose mode is enabled
  if (!enableVerboseLogging && (level === 'info' || level === 'debug')) {
    return;
  }

  try {
    if (chrome.runtime?.id) {
      chrome.runtime.sendMessage(
        {
          type: 'log',
          level,
          message,
          data,
          timestamp: Date.now(),
          url: window.location.href,
        },
        () => {
          // Ignore errors if background script is not available
        },
      );
    }
  } catch (error) {
    // Ignore errors
  }
}

/**
 * Log info message
 */
export function logInfo(message: string, data?: unknown): void {
  if (!enableVerboseLogging) return;
  const fullMessage = `${LOG_PREFIX} ${message}`;
  console.log(fullMessage, data || '');
  sendLogToBackground('info', message, data);
}

/**
 * Log error message
 */
export function logError(message: string, error?: unknown): void {
  const reason = String(error || '');
  if (reason.includes('Extension context invalidated')) {
    return;
  }
  const fullMessage = `${LOG_PREFIX} ❌ ${message}`;
  console.error(fullMessage, error || '');
  sendLogToBackground('error', message, error);
}

/**
 * Log warning message
 */
export function logWarning(message: string, data?: unknown): void {
  const fullMessage = `${LOG_PREFIX} ⚠️ ${message}`;
  console.warn(fullMessage, data || '');
  sendLogToBackground('warning', message, data);
}

/**
 * Log debug message
 */
export function logDebug(message: string, data?: unknown): void {
  if (!enableVerboseLogging) return;
  const fullMessage = `${LOG_PREFIX} 🔍 ${message}`;
  console.log(fullMessage, data || '');
  sendLogToBackground('debug', message, data);
}
