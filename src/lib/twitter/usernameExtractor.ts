/**
 * Extract username from various Twitter/X UI elements
 * @param element - DOM element to extract username from
 * @returns Username string or null if not found
 */
export function extractUsername(element: Element): string | null {
  // Try data-testid="UserName" or "User-Name" first (most reliable)
  const usernameElement = element.querySelector(
    '[data-testid="UserName"], [data-testid="User-Name"]',
  );
  if (usernameElement) {
    const links = usernameElement.querySelectorAll('a[href^="/"]');
    for (const link of links) {
      const href = link.getAttribute('href');
      const match = href?.match(/^\/([^\/\?]+)/);
      if (match && match[1]) {
        const username = match[1];

        // Filter out common routes
        const excludedRoutes = [
          'home',
          'explore',
          'notifications',
          'messages',
          'i',
          'compose',
          'search',
          'settings',
          'bookmarks',
          'lists',
          'communities',
        ];

        if (
          !excludedRoutes.includes(username) &&
          !username.startsWith('hashtag') &&
          !username.startsWith('search') &&
          username.length > 0 &&
          username.length < 20 // Usernames are typically short
        ) {
          return username;
        }
      }
    }
  }

  // Try finding username links in the entire element (broader search)
  const allLinks = element.querySelectorAll('a[href^="/"]');
  const seenUsernames = new Set<string>();

  for (const link of allLinks) {
    const href = link.getAttribute('href');
    if (!href) continue;

    const match = href.match(/^\/([^\/\?]+)/);
    if (!match || !match[1]) continue;

    const potentialUsername = match[1];

    // Skip if we've already checked this username
    if (seenUsernames.has(potentialUsername)) continue;
    seenUsernames.add(potentialUsername);

    // Filter out routes and invalid usernames
    const excludedRoutes = [
      'home',
      'explore',
      'notifications',
      'messages',
      'i',
      'compose',
      'search',
      'settings',
      'bookmarks',
      'lists',
      'communities',
      'hashtag',
    ];
    if (
      excludedRoutes.some(
        route =>
          potentialUsername === route || potentialUsername.startsWith(route),
      )
    ) {
      continue;
    }

    // Skip status/tweet links
    if (potentialUsername.includes('status') || potentialUsername.match(/^\d+$/)) {
      continue;
    }

    // Check link text/content for username indicators
    const text = link.textContent?.trim() || '';
    const linkText = text.toLowerCase();
    const usernameLower = potentialUsername.toLowerCase();

    // If link text starts with @, it's definitely a username
    if (text.startsWith('@')) {
      return potentialUsername;
    }

    // If link text matches the username (without @), it's likely a username
    if (linkText === usernameLower || linkText === `@${usernameLower}`) {
      return potentialUsername;
    }

    // Check if link is in a UserName container or has username-like structure
    const parent = link.closest('[data-testid="UserName"], [data-testid="User-Name"]');
    if (parent) {
      // If it's in a UserName container and looks like a username, return it
      if (
        potentialUsername.length > 0 &&
        potentialUsername.length < 20 &&
        !potentialUsername.includes('/')
      ) {
        return potentialUsername;
      }
    }

    // Also check if link text is @username format
    if (text && text.trim().startsWith('@')) {
      const atUsername = text.trim().substring(1);
      if (atUsername === potentialUsername) {
        return potentialUsername;
      }
    }
  }

  // Last resort: look for @username pattern in text content and verify with link
  const textContent = element.textContent || '';
  const atMentionMatches = textContent.matchAll(/@([a-zA-Z0-9_]+)/g);
  for (const match of atMentionMatches) {
    const username = match[1];
    // Verify it's actually a link in a User-Name container
    const link = element.querySelector(
      `a[href="/${username}"], a[href^="/${username}?"]`,
    );
    if (link) {
      // Make sure it's in a username context, not just mentioned in tweet text
      const isInUserNameContainer = link.closest(
        '[data-testid="UserName"], [data-testid="User-Name"]',
      );
      if (isInUserNameContainer) {
        return username;
      }
    }
  }

  return null;
}

/**
 * Find handle section in a container
 * @param container - Container element to search in
 * @param screenName - Username to find
 * @returns Handle section element or null
 */
export function findHandleSection(
  container: Element,
  screenName: string,
): Element | null {
  return (
    Array.from(container.querySelectorAll('div')).find(div => {
      const link = div.querySelector(`a[href="/${screenName}"]`);
      if (link) {
        const text = link.textContent?.trim();
        return text === `@${screenName}`;
      }
      return false;
    }) || null
  );
}

