/**
 * Page script that runs in page context to access Twitter API with cookies
 * This file will be bundled separately and injected into the page
 * Must be IIFE format - no imports/exports
 */

(function () {
  // Store headers from Twitter's own API calls
  let twitterHeaders: Record<string, string> | null = null;
  let headersReady = false;

  /**
   * Capture headers from a request
   */
  function captureHeaders(headers: HeadersInit | undefined): void {
    if (!headers) return;

    const headerObj: Record<string, string> = {};
    if (headers instanceof Headers) {
      headers.forEach((value, key) => {
        headerObj[key] = value;
      });
    } else if (headers instanceof Object) {
      // Copy all headers
      for (const [key, value] of Object.entries(headers)) {
        headerObj[key] = String(value);
      }
    }

    // Replace headers completely (don't merge) to ensure we get auth tokens
    twitterHeaders = headerObj;
    headersReady = true;
  }

  // Intercept fetch to capture Twitter's headers
  const originalFetch = window.fetch;
  window.fetch = function (...args: Parameters<typeof fetch>) {
    const url = args[0];
    const options = args[1] || {};

    // If it's a Twitter GraphQL API call, capture ALL headers
    if (typeof url === 'string' && url.includes('x.com/i/api/graphql')) {
      if (options.headers) {
        captureHeaders(options.headers);
      }
    }

    return originalFetch.apply(this, args);
  };

  // Also intercept XMLHttpRequest
  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (
    method: string,
    url: string | URL,
    ...rest: unknown[]
  ) {
    (this as unknown as { _url: string })._url = String(url);
    return originalXHROpen.apply(this, [method, url, ...rest]);
  };

  XMLHttpRequest.prototype.send = function (...args: unknown[]) {
    const self = this as unknown as {
      _url: string;
      _headers?: Record<string, string>;
    };
    if (self._url && self._url.includes('x.com/i/api/graphql')) {
      const headers: Record<string, string> = {};
      // Try to get headers from setRequestHeader
      if (self._headers) {
        Object.assign(headers, self._headers);
      }
      captureHeaders(headers);
    }
    return originalXHRSend.apply(this, args);
  };

  const originalSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.setRequestHeader = function (
    header: string,
    value: string,
  ) {
    const self = this as unknown as { _headers?: Record<string, string> };
    if (!self._headers) self._headers = {};
    self._headers[header] = value;
    return originalSetRequestHeader.apply(this, [header, value]);
  };

  // Wait a bit for Twitter to make some API calls first
  setTimeout(() => {
    if (!headersReady) {
      twitterHeaders = {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      };
      headersReady = true;
    }
  }, 3000);

  // Listen for fetch requests from content script via postMessage
  window.addEventListener('message', async function (event: MessageEvent) {
    // Only accept messages from our extension
    if (event.data && event.data.type === '__fetchLocation') {
      const { screenName, requestId } = event.data;

      // Wait for headers to be ready
      if (!headersReady) {
        let waitCount = 0;
        while (!headersReady && waitCount < 30) {
          await new Promise((resolve) => setTimeout(resolve, 100));
          waitCount++;
        }
      }

      try {
        const variables = JSON.stringify({ screenName });
        const url = `https://x.com/i/api/graphql/XRqGa7EeokUU5kppkh13EA/AboutAccountQuery?variables=${encodeURIComponent(variables)}`;

        // Use captured headers or minimal defaults
        const headers = twitterHeaders || {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        };

        // Ensure credentials are included
        const response = await fetch(url, {
          method: 'GET',
          credentials: 'include',
          headers: headers,
          referrer: window.location.href,
          referrerPolicy: 'origin-when-cross-origin',
        });

        let location: string | null = null;
        if (response.ok) {
          const data = await response.json();
          location =
            data?.data?.user_result_by_screen_name?.result?.about_profile
              ?.account_based_in || null;
        } else {
          // Handle rate limiting
          if (response.status === 429) {
            const resetTime = response.headers.get('x-rate-limit-reset');

            if (resetTime) {
              const waitTime =
                new Date(parseInt(resetTime) * 1000).getTime() - Date.now();

              // Store rate limit info for content script
              window.postMessage(
                {
                  type: '__rateLimitInfo',
                  resetTime: parseInt(resetTime),
                  waitTime: Math.max(0, waitTime),
                },
                '*',
              );
            }
          }
        }

        // Send response back to content script via postMessage
        // Include error status so content script knows not to cache on rate limit
        window.postMessage(
          {
            type: '__locationResponse',
            screenName,
            location,
            requestId,
            isRateLimited: response.status === 429,
          },
          '*',
        );
      } catch {
        window.postMessage(
          {
            type: '__locationResponse',
            screenName,
            location: null,
            requestId,
          },
          '*',
        );
      }
    }
  });
})();
