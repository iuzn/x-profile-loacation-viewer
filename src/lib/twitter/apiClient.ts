/**
 * Twitter GraphQL API client with rate limiting
 */

import rateLimitStorage from '@/shared/storages/rateLimitStorage';

// Throttle aggressively to avoid 429s. Slightly faster but still safe.
const MIN_REQUEST_INTERVAL = 1500;
const MAX_CONCURRENT_REQUESTS = 1;
const REQUEST_TIMEOUT = 10000; // 10 seconds

interface RequestQueueItem {
  screenName: string;
  resolve: (location: string | null) => void;
  reject: (error: Error) => void;
}

class TwitterAPIClient {
  private requestQueue: RequestQueueItem[] = [];
  private isProcessingQueue = false;
  private lastRequestTime = 0;
  private activeRequests = 0;
  private rateLimitResetTime = 0; // Unix timestamp when rate limit resets
  private processingUsernames = new Set<string>();

  constructor() {
    this.bootstrapRateLimit();
  }

  private async bootstrapRateLimit() {
    try {
      const resumeAtMs = await rateLimitStorage.get();
      const now = Date.now();
      if (resumeAtMs > now) {
        this.rateLimitResetTime = Math.floor(resumeAtMs / 1000);
      } else if (resumeAtMs !== 0) {
        await rateLimitStorage.set(0);
      }
    } catch {
      // ignore
    }
  }

  private async setRateLimitHold(resetSecondsFromEpoch: number) {
    this.rateLimitResetTime = resetSecondsFromEpoch;
    await rateLimitStorage.set(resetSecondsFromEpoch * 1000);
  }

  /**
   * Process request queue with rate limiting
   */
  private async processRequestQueue(): Promise<void> {
    if (this.isProcessingQueue || this.requestQueue.length === 0) {
      return;
    }

    // Check if we're rate limited
    if (this.rateLimitResetTime > 0) {
      const now = Math.floor(Date.now() / 1000);
      if (now < this.rateLimitResetTime) {
        const waitTime = (this.rateLimitResetTime - now) * 1000;
        setTimeout(
          () => this.processRequestQueue(),
          Math.min(waitTime, 60000),
        ); // Check every minute max
        return;
      } else {
        // Rate limit expired, reset
        this.rateLimitResetTime = 0;
        try {
          await rateLimitStorage.set(0);
        } catch {
          // ignore
        }
      }
    }

    this.isProcessingQueue = true;

    while (
      this.requestQueue.length > 0 &&
      this.activeRequests < MAX_CONCURRENT_REQUESTS
    ) {
      const now = Date.now();
      const timeSinceLastRequest = now - this.lastRequestTime;

      // Wait if needed to respect rate limit
      if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
        await new Promise(resolve =>
          setTimeout(resolve, MIN_REQUEST_INTERVAL - timeSinceLastRequest),
        );
      }

      const { screenName, resolve, reject } = this.requestQueue.shift()!;
      this.activeRequests++;
      this.lastRequestTime = Date.now();

      // Make the request
      this.makeLocationRequest(screenName)
        .then(location => {
          resolve(location);
        })
        .catch(error => {
          reject(error);
        })
        .finally(() => {
          this.activeRequests--;
          // Continue processing queue
          setTimeout(() => this.processRequestQueue(), 200);
        });
    }

    this.isProcessingQueue = false;
  }

  /**
   * Make actual API request via page script
   */
  private makeLocationRequest(screenName: string): Promise<string | null> {
    return new Promise((resolve, reject) => {
      const requestId = Date.now() + Math.random();

      // Listen for response via postMessage
      const handler = (event: MessageEvent) => {
        // Only accept messages from the page (not from extension)
        if (event.source !== window) return;

        if (
          event.data &&
          event.data.type === '__locationResponse' &&
          event.data.screenName === screenName &&
          event.data.requestId === requestId
        ) {
          window.removeEventListener('message', handler);
          const location = event.data.location;
          const isRateLimited = event.data.isRateLimited || false;

          // Handle rate limiting
          if (isRateLimited && event.data.resetTime) {
            this.setRateLimitHold(event.data.resetTime).catch(() => {
              this.rateLimitResetTime = event.data.resetTime;
            });
          } else if (isRateLimited) {
            const fallbackReset = Math.floor(Date.now() / 1000) + 60;
            this.setRateLimitHold(fallbackReset).catch(() => {
              this.rateLimitResetTime = fallbackReset;
            });
          }

          resolve(location || null);
        }
      };

      window.addEventListener('message', handler);

      // Send fetch request to page script via postMessage
      window.postMessage(
        {
          type: '__fetchLocation',
          screenName,
          requestId,
        },
        '*',
      );

      // Timeout after 10 seconds
      setTimeout(() => {
        window.removeEventListener('message', handler);
        resolve(null);
      }, REQUEST_TIMEOUT);
    });
  }

  /**
   * Get user location from Twitter API (with caching and rate limiting)
   */
  async getUserLocation(screenName: string): Promise<string | null> {
    // Check if already processing
    if (this.processingUsernames.has(screenName)) {
      // Wait a bit and retry
      await new Promise(resolve => setTimeout(resolve, 500));
      return this.getUserLocation(screenName);
    }

    this.processingUsernames.add(screenName);

    try {
      // Queue the request
      return new Promise((resolve, reject) => {
        this.requestQueue.push({ screenName, resolve, reject });
        this.processRequestQueue();
      });
    } finally {
      this.processingUsernames.delete(screenName);
    }
  }

  /**
   * Set rate limit reset time
   */
  setRateLimitResetTime(resetTime: number): void {
    this.rateLimitResetTime = resetTime;
  }
}

export const twitterAPIClient = new TwitterAPIClient();
