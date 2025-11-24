// /pages/background/index.ts
import reloadOnUpdate from 'virtual:reload-on-update-in-background-script';
import 'webextension-polyfill';
 
reloadOnUpdate('pages/background');
reloadOnUpdate('pages/content/style.scss');

const SUPPORTED_HOSTS = [
  /^https:\/\/(?:[\w-]+\.)?x\.com(?:\/|$)/i,
  /^https:\/\/(?:[\w-]+\.)?twitter\.com(?:\/|$)/i,
];

// Popup is always enabled via manifest - no dynamic setup needed

function isSupportedUrl(url?: string | null) {
  if (!url) return false;
  return SUPPORTED_HOSTS.some((pattern) => pattern.test(url));
}

// Notify content scripts about SPA route changes
async function notifyRouteChange(
  tabId: number,
  url: string,
  method: 'historyStateUpdated' | 'tabUpdated',
) {
  if (!isSupportedUrl(url)) return;

  try {
    await chrome.tabs.sendMessage(tabId, {
      message: 'route_changed',
      url,
      method,
      timestamp: Date.now(),
    });
  } catch (error) {
    // Content script might not be injected yet; ignore
  }
}

// Browser action click handler removed - popup is handled by manifest default_popup
// No need for dynamic popup setup or injected UI toggle

// Listen for tab URL changes (for location viewer)
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url && tab.url) {
    void notifyRouteChange(tabId, changeInfo.url, 'tabUpdated');
  }
});

// Detect SPA navigations (pushState/replaceState)
chrome.webNavigation.onHistoryStateUpdated.addListener((details) => {
  if (details.tabId >= 0 && details.url) {
    void notifyRouteChange(details.tabId, details.url, 'historyStateUpdated');
  }
});


export {};
