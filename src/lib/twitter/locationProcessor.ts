/**
 * Location processor - handles fetching and displaying user locations
 */

import { extractUsername } from './usernameExtractor';
import { twitterAPIClient } from './apiClient';
import {
  getCachedLocation,
  setCachedLocation,
  NULL_CACHE_TTL_MS,
} from '@/shared/storages/locationCacheStorage';
import { addFlagToUsername, createLoadingShimmer } from './flagDisplay';
import { findHandleSection } from './usernameExtractor';
import type { LocationProcessingMode } from '@/shared/storages/locationModeStorage';

const processingUsernames = new Set<string>();
export const GIVE_UP_STATUS = 'giveup';
let processingMode: LocationProcessingMode = 'hover';

export function setProcessingMode(mode: LocationProcessingMode) {
  processingMode = mode;
}

/**
 * Process a single username element
 */
export async function processUsernameElement(
  container: Element,
  extensionEnabled: boolean,
): Promise<void> {
  if (!extensionEnabled) {
    return;
  }

  const screenName = extractUsername(container);
  if (!screenName) {
    return;
  }

  const status = (container as HTMLElement).dataset.flagAdded;
  if (
    status === 'true' ||
    status === 'processing' ||
    status === GIVE_UP_STATUS
  ) {
    return; // Already processed or processing
  }

  // Check if already processing this username
  if (processingUsernames.has(screenName)) {
    // Wait a bit and check if flag was added by the other process
    await new Promise((resolve) => setTimeout(resolve, 500));
    if ((container as HTMLElement).dataset.flagAdded === 'true') {
      return;
    }
    // If still not added, mark this container as waiting
    (container as HTMLElement).dataset.flagAdded = 'waiting';
    return;
  }

  // Mark as processing
  (container as HTMLElement).dataset.flagAdded = 'processing';
  processingUsernames.add(screenName);

  // Find User-Name container for shimmer placement
  const userNameContainer = container.querySelector(
    '[data-testid="UserName"], [data-testid="User-Name"]',
  );

  // Create and insert loading shimmer
  const shimmerSpan = createLoadingShimmer();
  let shimmerInserted = false;

  if (userNameContainer) {
    // Try to insert shimmer before handle section
    const handleSection = findHandleSection(userNameContainer, screenName);
    if (handleSection && handleSection.parentNode) {
      try {
        handleSection.parentNode.insertBefore(shimmerSpan, handleSection);
        shimmerInserted = true;
      } catch (e) {
        // Fallback: insert at end of container
        try {
          userNameContainer.appendChild(shimmerSpan);
          shimmerInserted = true;
        } catch (e2) {
          // Silent fail
        }
      }
    } else {
      // Fallback: insert at end of container
      try {
        userNameContainer.appendChild(shimmerSpan);
        shimmerInserted = true;
      } catch (e) {
        // Silent fail
      }
    }
  }

  try {
    // Check cache first
    const cachedLocation = await getCachedLocation(screenName);
    let location: string | null;

    if (cachedLocation !== undefined) {
      // Use cached location
      location = cachedLocation;
    } else {
      // Fetch from API
      location = await twitterAPIClient.getUserLocation(screenName);

      // Cache the result (even if null, but don't cache rate limit failures)
      await setCachedLocation(
        screenName,
        location,
        location === null ? NULL_CACHE_TTL_MS : undefined,
      );
    }

    // Remove shimmer
    if (shimmerInserted && shimmerSpan.parentNode) {
      shimmerSpan.remove();
    }

    if (!location) {
      (container as HTMLElement).dataset.flagAdded = GIVE_UP_STATUS;
      return;
    }

    // Add flag
    await addFlagToUsername(container, screenName, location);

    // Also mark any other containers waiting for this username
    const waitingContainers = document.querySelectorAll(
      `[data-flag-added="waiting"]`,
    );
    waitingContainers.forEach((waitingContainer) => {
      const waitingUsername = extractUsername(waitingContainer);
      if (waitingUsername === screenName) {
        // Try to add flag to this container too
        processUsernameElement(waitingContainer, extensionEnabled).catch(
          () => {},
        );
      }
    });
  } catch {
    // Remove shimmer on error
    if (shimmerInserted && shimmerSpan.parentNode) {
      shimmerSpan.remove();
    }
    (container as HTMLElement).dataset.flagAdded = GIVE_UP_STATUS;
  } finally {
    // Ensure shimmer is removed on any exit path
    if (shimmerInserted && shimmerSpan.parentNode) {
      shimmerSpan.remove();
    }
    // Remove from processing set
    processingUsernames.delete(screenName);
  }
}

/**
 * Process all username elements on the page
 */
export async function processUsernames(
  extensionEnabled: boolean,
): Promise<void> {
  if (!extensionEnabled) {
    return;
  }

  // Find all tweet/article containers (including quoted tweets), user cells and username blocks, then keep only those in viewport
  const allContainers = document.querySelectorAll(
    'article[data-testid="tweet"], [data-testid="tweet"], [role="link"][data-testid="tweet"], [data-testid="UserCell"], [data-testid="User-Names"], [data-testid="User-Name"]',
  );
  // Also include any link elements that look like username handles
  const anchorHandles = document.querySelectorAll(
    'a[href^="/"]:not([data-flag-added])',
  );
  const viewportHeight = window.innerHeight || 0;
  const visibleContainers: Element[] = [];

  allContainers.forEach((container) => {
    const rect = container.getBoundingClientRect();
    const buffer = 150; // small buffer to include slightly off-screen items
    const inView = rect.top < viewportHeight + buffer && rect.bottom > -buffer;
    if (inView) {
      visibleContainers.push(container);
    }
  });

  // Add anchors that are visible and look like @handle
  anchorHandles.forEach((anchor) => {
    const rect = anchor.getBoundingClientRect();
    const buffer = 150;
    const inView = rect.top < viewportHeight + buffer && rect.bottom > -buffer;
    if (!inView) return;
    const href = anchor.getAttribute('href') || '';
    const match = href.match(/^\/([A-Za-z0-9_]{1,50})(?:\/|$|\?)/);
    const text = anchor.textContent?.trim() || '';
    if (match) {
      const screenName = match[1];
      // Only consider if text resembles @username or exact username
      if (text === `@${screenName}` || text === screenName) {
        visibleContainers.push(anchor);
      }
    }
  });

  if (processingMode === 'hover') {
    // Bind hover listeners to visible containers; fetch on demand
    visibleContainers.forEach((container) => {
      const elem = container as HTMLElement;
      if (elem.dataset.flagHoverBound === 'true') return;
      elem.dataset.flagHoverBound = 'true';
      elem.addEventListener('mouseenter', () => {
        processUsernameElement(container, extensionEnabled).catch(() => {});
      });
    });
    return;
  }

  for (const container of visibleContainers) {
    const screenName = extractUsername(container);
    if (screenName) {
      const status = (container as HTMLElement).dataset.flagAdded;
      if (!status || status === 'waiting') {
        // Process in parallel but limit concurrency (actual queue in apiClient)
        processUsernameElement(container, extensionEnabled).catch(() => {
          (container as HTMLElement).dataset.flagAdded = GIVE_UP_STATUS;
        });
      }
    }
  }
}
