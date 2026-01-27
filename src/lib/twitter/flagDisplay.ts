/**
 * Flag display and DOM manipulation utilities
 */

import { getCountryFlag } from '@/lib/countryFlags';
import { findHandleSection } from './usernameExtractor';
import { GIVE_UP_STATUS } from './locationProcessor';

/**
 * Create loading shimmer placeholder
 */
export function createLoadingShimmer(): HTMLElement {
  const shimmer = document.createElement('span');
  shimmer.setAttribute('data-twitter-flag-shimmer', 'true');
  shimmer.style.display = 'inline-block';
  shimmer.style.width = '20px';
  shimmer.style.height = '16px';
  shimmer.style.marginLeft = '4px';
  shimmer.style.marginRight = '4px';
  shimmer.style.verticalAlign = 'middle';
  shimmer.style.borderRadius = '2px';
  shimmer.style.background =
    'linear-gradient(90deg, rgba(113, 118, 123, 0.2) 25%, rgba(113, 118, 123, 0.4) 50%, rgba(113, 118, 123, 0.2) 75%)';
  shimmer.style.backgroundSize = '200% 100%';
  shimmer.style.animation = 'shimmer 1.5s infinite';

  // Add animation keyframes if not already added
  if (!document.getElementById('twitter-flag-shimmer-style')) {
    const style = document.createElement('style');
    style.id = 'twitter-flag-shimmer-style';
    style.textContent = `
      @keyframes shimmer {
        0% {
          background-position: -200% 0;
        }
        100% {
          background-position: 200% 0;
        }
      }
    `;
    document.head.appendChild(style);
  }

  return shimmer;
}

/**
 * Find username link in container
 */
function findUsernameLink(
  container: Element,
  screenName: string,
): HTMLAnchorElement | null {
  // Find the User-Name container
  const userNameContainer = container.querySelector(
    '[data-testid="UserName"], [data-testid="User-Name"]',
  );

  if (!userNameContainer) {
    return null;
  }

  // Strategy 1: Find link with @username text content (most reliable)
  const containerLinks = userNameContainer.querySelectorAll('a[href^="/"]');
  for (const link of containerLinks) {
    const text = link.textContent?.trim();
    const href = link.getAttribute('href');
    const match = href?.match(/^\/([^\/\?]+)/);

    // Prioritize links that have @username as text
    if (match && match[1] === screenName) {
      if (text === `@${screenName}` || text === screenName) {
        return link as HTMLAnchorElement;
      }
    }
  }

  // Strategy 2: Find any link with @username text in UserName container
  for (const link of containerLinks) {
    const text = link.textContent?.trim();
    if (text === `@${screenName}`) {
      return link as HTMLAnchorElement;
    }
  }

  // Strategy 3: Find link with exact matching href
  const links = container.querySelectorAll('a[href^="/"]');
  for (const link of links) {
    const href = link.getAttribute('href');
    const text = link.textContent?.trim();
    if (
      (href === `/${screenName}` || href?.startsWith(`/${screenName}?`)) &&
      (text === `@${screenName}` || text === screenName)
    ) {
      return link as HTMLAnchorElement;
    }
  }

  // Strategy 4: Fallback to any matching href
  for (const link of links) {
    const href = link.getAttribute('href');
    const match = href?.match(/^\/([^\/\?]+)/);
    if (match && match[1] === screenName) {
      // Skip if this looks like a display name link (has verification badge nearby)
      const hasVerificationBadge = link
        .closest('[data-testid="User-Name"]')
        ?.querySelector('[data-testid="icon-verified"]');
      if (
        !hasVerificationBadge ||
        link.textContent?.trim() === `@${screenName}`
      ) {
        return link as HTMLAnchorElement;
      }
    }
  }

  // Strategy 5: If container itself is a link to the username
  if (container instanceof HTMLAnchorElement) {
    const href = container.getAttribute('href') || '';
    const match = href.match(/^\/([^\/\?]+)/);
    const text = container.textContent?.trim() || '';
    if (match && match[1] === screenName) {
      if (text === `@${screenName}` || text === screenName) {
        return container;
      }
    }
  }

  return null;
}

/**
 * Add flag to username element
 */
export async function addFlagToUsername(
  usernameElement: Element,
  screenName: string,
  location: string | null,
): Promise<boolean> {
  // Check if flag already added
  if ((usernameElement as HTMLElement).dataset.flagAdded === 'true') {
    return false;
  }

  if (!location) {
    (usernameElement as HTMLElement).dataset.flagAdded = GIVE_UP_STATUS;
    return false;
  }

  // Get flag emoji
  const flag = getCountryFlag(location);
  if (!flag) {
    (usernameElement as HTMLElement).dataset.flagAdded = GIVE_UP_STATUS;
    return false;
  }

  // Find username link
  const usernameLink = findUsernameLink(usernameElement, screenName);
  if (!usernameLink) {
    (usernameElement as HTMLElement).dataset.flagAdded = GIVE_UP_STATUS;
    return false;
  }

  // Check if flag already exists
  const existingFlag = usernameElement.querySelector('[data-twitter-flag]');
  if (existingFlag) {
    (usernameElement as HTMLElement).dataset.flagAdded = 'true';
    return false;
  }

  // Find User-Name container
  let containerForFlag: Element | null = usernameElement.querySelector(
    '[data-testid="UserName"], [data-testid="User-Name"]',
  );

  if (!containerForFlag) {
    // Fallback: closest wrapper around the username link or the element itself
    containerForFlag =
      usernameLink.closest(
        '[data-testid="UserName"], [data-testid="User-Name"]',
      ) || usernameElement;
  }

  // Create flag span
  const flagSpan = document.createElement('span');
  flagSpan.textContent = ` ${flag}`;
  flagSpan.setAttribute('data-twitter-flag', 'true');
  flagSpan.style.marginLeft = '4px';
  flagSpan.style.marginRight = '4px';
  flagSpan.style.display = 'inline';
  flagSpan.style.color = 'inherit';
  flagSpan.style.lineHeight = '20px';
  flagSpan.style.verticalAlign = 'middle';

  // Find the handle section
  const handleSection = findHandleSection(containerForFlag, screenName);
  let inserted = false;

  // Strategy 1: Insert right before the handle section div
  if (handleSection && handleSection.parentNode === containerForFlag) {
    try {
      containerForFlag.insertBefore(flagSpan, handleSection);
      inserted = true;
    } catch {
      // Silent fail
    }
  }

  // Strategy 2: Find the handle section's parent and insert before it
  if (!inserted && handleSection && handleSection.parentNode) {
    try {
      const handleParent = handleSection.parentNode;
      if (handleParent !== containerForFlag && handleParent.parentNode) {
        handleParent.parentNode.insertBefore(flagSpan, handleParent);
        inserted = true;
      } else if (handleParent === containerForFlag) {
        containerForFlag.insertBefore(flagSpan, handleSection);
        inserted = true;
      }
    } catch {
      // Silent fail
    }
  }

  // Strategy 3: Find display name container and insert after it
  if (!inserted && handleSection) {
    try {
      const displayNameLink = containerForFlag.querySelector('a[href^="/"]');
      if (displayNameLink) {
        const displayNameContainer = displayNameLink.closest('div');
        if (displayNameContainer && displayNameContainer.parentNode) {
          if (displayNameContainer.parentNode === handleSection.parentNode) {
            displayNameContainer.parentNode.insertBefore(
              flagSpan,
              handleSection,
            );
            inserted = true;
          } else {
            displayNameContainer.parentNode.insertBefore(
              flagSpan,
              displayNameContainer.nextSibling,
            );
            inserted = true;
          }
        }
      }
    } catch {
      // Silent fail
    }
  }

  // Strategy 4: If we have a username link, prefer inserting right before it (keeps flag to the left of handle)
  if (!inserted && usernameLink && usernameLink.parentNode) {
    try {
      usernameLink.parentNode.insertBefore(flagSpan, usernameLink);
      inserted = true;
    } catch {
      // Silent fail
    }
  }

  // Strategy 5: Insert at the end of User-Name container (fallback)
  if (!inserted) {
    try {
      containerForFlag.appendChild(flagSpan);
      inserted = true;
    } catch {
      // Silent fail
    }
  }

  if (inserted) {
    (usernameElement as HTMLElement).dataset.flagAdded = 'true';
    return true;
  } else {
    (usernameElement as HTMLElement).dataset.flagAdded = GIVE_UP_STATUS;
    return false;
  }
}

/**
 * Remove all flags (when extension is disabled)
 */
export function removeAllFlags(): void {
  const flags = document.querySelectorAll('[data-twitter-flag]');
  flags.forEach((flag) => flag.remove());

  // Also remove any loading shimmers
  const shimmers = document.querySelectorAll('[data-twitter-flag-shimmer]');
  shimmers.forEach((shimmer) => shimmer.remove());

  // Reset flag added markers
  const containers = document.querySelectorAll('[data-flag-added]');
  containers.forEach((container) => {
    delete (container as HTMLElement).dataset.flagAdded;
  });
}
