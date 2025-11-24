/**
 * Inject page script into page context to access Twitter API with proper cookies
 */

let pageScriptInjected = false;

/**
 * Inject page script into page context
 */
export function injectPageScript(): void {
  if (pageScriptInjected) {
    return;
  }

  // Check if chrome.runtime is available
  if (!chrome.runtime?.id) {
    return;
  }

  const script = document.createElement('script');
  // Page script will be built to src/pages/content/pageScript.js
  const scriptUrl = chrome.runtime.getURL('src/pages/content/pageScript.js');
  script.src = scriptUrl;
  script.onload = () => {
    script.remove();
  };
  
  try {
    (document.head || document.documentElement).appendChild(script);
  } catch {
    return;
  }

  // Listen for rate limit info from page script
  window.addEventListener('message', (event: MessageEvent) => {
    if (event.source !== window) return;
    if (event.data && event.data.type === '__rateLimitInfo') {
      // Rate limit info will be handled by API client
    }
  });

  pageScriptInjected = true;
}
