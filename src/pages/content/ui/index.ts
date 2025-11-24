void (async () => {
  try {
    // Load root UI (React component) - DISABLED: Only popup mode is used
    // await import('@/pages/content/ui/root');

    // Load location viewer controller
    const locationViewerModule = await import('@/pages/content/locationViewer');

    // Only run on Twitter/X pages
    const isTwitterPage =
      window.location.hostname === 'x.com' ||
      window.location.hostname === 'twitter.com' ||
      window.location.hostname.endsWith('.x.com') ||
      window.location.hostname.endsWith('.twitter.com');

    if (isTwitterPage) {
      // Initialize location viewer
      if (typeof locationViewerModule.initLocationViewer === 'function') {
        // Wait for page to load
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', () => {
            locationViewerModule.initLocationViewer().catch(() => {});
          });
        } else {
          locationViewerModule.initLocationViewer().catch(() => {});
        }
      }
    }

    // Listen for Chrome Extension messages
    chrome.runtime.onMessage.addListener((message, _sender, _sendResponse) => {
      try {
        // Handle extension toggle messages
        if (message.type === 'extensionToggle') {
          // This will be handled by locationViewer's message listener
          return false;
        }

        if (
          message.type === 'processingMode' &&
          message.mode &&
          typeof locationViewerModule.handleProcessingModeChange === 'function'
        ) {
          locationViewerModule.handleProcessingModeChange(message.mode);
          return false;
        }

        if (
          message.message === 'route_changed' &&
          message.url &&
          message.method &&
          typeof locationViewerModule.handleChromeRouteChange === 'function'
        ) {
          locationViewerModule.handleChromeRouteChange(
            message.url,
            message.method,
          );
          return false;
        }

        // Forward other messages (like browser_action_clicked) to existing system
        return false;
      } catch {
        return false;
      }
    });
  } catch {
    // Silent fail
  }
})();
