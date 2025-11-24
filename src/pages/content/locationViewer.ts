/**
 * Main location viewer controller
 * Handles initialization, mutation observation, and extension state management
 */

import { injectPageScript } from '@/lib/twitter/pageScriptInjector';
import {
  processUsernames,
  setProcessingMode,
} from '@/lib/twitter/locationProcessor';
import { removeAllFlags } from '@/lib/twitter/flagDisplay';
import extensionEnabledStorage from '@/shared/storages/extensionEnabledStorage';
import { cleanExpiredEntries } from '@/shared/storages/locationCacheStorage';
import locationModeStorage, {
  LocationProcessingMode,
} from '@/shared/storages/locationModeStorage';

let observer: MutationObserver | null = null;
let extensionEnabled = true;
let lastUrl = location.href;
const PROCESS_DEBOUNCE_MS = 800;
let processTimer: number | null = null;
let processingMode: LocationProcessingMode = 'hover';

function scheduleUsernameProcessing(
  reason: string,
  delay: number = PROCESS_DEBOUNCE_MS,
): void {
  if (!extensionEnabled) {
    return;
  }

  if (processTimer !== null) {
    clearTimeout(processTimer);
  }

  processTimer = window.setTimeout(() => {
    processTimer = null;
    processUsernames(extensionEnabled).catch(() => {});
  }, delay);
}

/**
 * Initialize observer for dynamically loaded content
 */
function initObserver(): void {
  if (observer) {
    observer.disconnect();
  }

  observer = new MutationObserver((mutations) => {
    // Don't process if extension is disabled
    if (!extensionEnabled) {
      return;
    }

    const hasNewNodes = mutations.some((m) => m.addedNodes.length > 0);
    if (hasNewNodes) {
      scheduleUsernameProcessing('mutation');
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

/**
 * Load enabled state from storage
 */
async function loadEnabledState(): Promise<void> {
  try {
    extensionEnabled = await extensionEnabledStorage.get();
  } catch {
    extensionEnabled = true; // Default to enabled
  }
}

async function loadProcessingMode(): Promise<void> {
  try {
    processingMode = await locationModeStorage.get();
    setProcessingMode(processingMode);
  } catch {
    processingMode = 'hover';
    setProcessingMode(processingMode);
  }
}

/**
 * Listen for toggle changes from popup
 */
function setupMessageListener(): void {
  chrome.runtime.onMessage.addListener((request, _sender, _sendResponse) => {
    if (request.type === 'extensionToggle') {
      extensionEnabled = request.enabled;

      if (extensionEnabled) {
        scheduleUsernameProcessing('toggle', 500);
      } else {
        removeAllFlags();
      }
    }
    return false;
  });
}

/**
 * Setup navigation tracking for SPA
 */
function setupNavigationTracking(): void {
  // Listen to history changes
  (function (history) {
    const pushState = history.pushState;
    const replaceState = history.replaceState;

    history.pushState = function (...args) {
      const result = pushState.apply(history, args);
      window.dispatchEvent(new Event('locationchange'));
      return result;
    };

    history.replaceState = function (...args) {
      const result = replaceState.apply(history, args);
      window.dispatchEvent(new Event('locationchange'));
      return result;
    };

    window.addEventListener('popstate', function () {
      window.dispatchEvent(new Event('locationchange'));
    });
  })(window.history);

  window.addEventListener('locationchange', () => {
    const url = location.href;
    if (url !== lastUrl) {
      lastUrl = url;
      scheduleUsernameProcessing('locationchange', 1200);
    }
  });
}

/**
 * Setup storage change listener
 */
function setupStorageListener(): void {
  chrome.storage.local.onChanged.addListener((changes) => {
    if (changes['extension_enabled']) {
      const newValue = changes['extension_enabled'].newValue;
      extensionEnabled = newValue !== undefined ? newValue : true;

      if (extensionEnabled) {
        scheduleUsernameProcessing('storage-change', 500);
      } else {
        removeAllFlags();
      }
    }

    if (changes['location_processing_mode']) {
      const newMode = changes['location_processing_mode'].newValue;
      if (newMode) {
        processingMode = newMode;
        setProcessingMode(processingMode);
        scheduleUsernameProcessing('mode-change', 300);
      }
    }
  });
}

/**
 * Main initialization
 */
export async function initLocationViewer(): Promise<void> {
  try {
    // Load enabled state first
    await loadEnabledState();
    await loadProcessingMode();

    // Clean expired cache entries periodically
    try {
      await cleanExpiredEntries();
    } catch {
      // Ignore storage errors (e.g., extension context invalidated)
    }
    setInterval(() => {
      cleanExpiredEntries().catch(() => {});
    }, 300000); // Every 5 minutes

    // Only proceed if extension is enabled
    if (!extensionEnabled) {
      return;
    }

    // Inject page script
    injectPageScript();

    // Setup message listener
    setupMessageListener();

    // Setup storage listener
    setupStorageListener();

    // Setup navigation tracking
    setupNavigationTracking();

    // Wait a bit for page to fully load
    scheduleUsernameProcessing('initial-load', 2000);

    // Set up observer for new content
    initObserver();
  } catch (error) {
    throw error;
  }
}

/**
 * Handle route change messages from background script
 */
export function handleChromeRouteChange(url: string, method: string): void {
  if (!url || url === lastUrl) {
    return;
  }

  lastUrl = url;
  scheduleUsernameProcessing('route-change', 1200);
}

/**
 * Handle processing mode change messages
 */
export function handleProcessingModeChange(mode: LocationProcessingMode): void {
  if (!mode) return;
  processingMode = mode;
  setProcessingMode(mode);
  scheduleUsernameProcessing('mode-change', 300);
}
