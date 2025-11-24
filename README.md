# X Profile Country Viewer

<div align="center" style="margin-top: 8%; margin-bottom: 8%;">
  <img src="public/banner.png" alt="X Profile Country Viewer Logo" />
</div>

A Chrome extension that displays country flags next to user profiles on X (Twitter) based on their location information from their profile's "About" section.

## 🚀 Features

- 🏳️ **Country Flags** - Automatically displays country flags next to user profiles
- 📍 **Location Detection** - Extracts location information from X profile's About section
- ⚡️ **Smart Caching** - 30-day cache system to minimize API requests
- 🚦 **Rate Limiting** - Intelligent rate limit handling to avoid API restrictions
- 🔄 **Dynamic Content** - Automatically processes new profiles as you scroll
- 🎯 **SPA Support** - Works seamlessly with X's single-page application navigation
- ⚛️ **React 19** - Modern React with latest features
- 🔒 **TypeScript 5** - Full type safety
- 🎨 **TailwindCSS 3.4** - Beautiful, responsive UI
- 📦 **Manifest V3** - Modern Chrome extension standard

## 🎯 How It Works

1. **Profile Detection** - Automatically detects user profiles on X (Twitter) pages
2. **Location Fetching** - Queries X's GraphQL API to get user location from their About section
3. **Flag Display** - Shows country flag emoji next to the username based on location
4. **Smart Caching** - Caches location data for 30 days to reduce API calls
5. **Rate Limit Handling** - Respects API rate limits and queues requests intelligently

## 📦 Installation

1. Clone the repository

```bash
git clone <repository-url>
cd x-profile-country-viewer
```

2. Install dependencies

```bash
# Using Bun (recommended)
bun i

# Or using npm
npm install
```

3. Build the extension

```bash
bun build
```

4. Load the extension:
   - Open Chrome
   - Navigate to `chrome://extensions`
   - Enable "Developer mode"
   - Click "Load unpacked" and select the `build` directory

## 🛠️ Development

### Available Scripts

- `bun dev` - Start development server with HMR
- `bun build` - Build for production
- `bun build:watch` - Build and watch for changes
- `bun lint` - Run ESLint
- `bun lint:fix` - Fix ESLint issues
- `bun prettier` - Format code

### Project Structure

```
├── src/
│   ├── components/        # Reusable React components
│   │   ├── layout/        # Layout components
│   │   └── views/         # Main view components
│   ├── context/           # React contexts
│   ├── hooks/             # Custom React hooks
│   ├── lib/               # Core libraries and utilities
│   │   ├── twitter/       # Twitter/X specific utilities
│   │   │   ├── apiClient.ts        # Twitter API client with rate limiting
│   │   │   ├── flagDisplay.ts      # Flag display and DOM manipulation
│   │   │   ├── locationProcessor.ts # Location processing logic
│   │   │   ├── pageScriptInjector.ts # Page script injection
│   │   │   └── usernameExtractor.ts  # Username extraction utilities
│   │   └── countryFlags.ts # Country flag mapping
│   ├── pages/             # Extension entry points
│   │   ├── background/    # Background script
│   │   ├── content/       # Content scripts
│   │   │   ├── locationViewer.ts    # Main location viewer controller
│   │   │   ├── pageScript.ts        # Page script (runs in page context)
│   │   │   └── ui/                  # React UI components
│   │   └── popup/         # Popup page
│   ├── shared/            # Shared components and utilities
│   │   └── storages/      # Storage utilities
│   │       ├── locationCacheStorage.ts    # Location cache storage
│   │       └── extensionEnabledStorage.ts # Extension enabled state
│   ├── styles/            # Global styles and SCSS
│   └── types/             # TypeScript type definitions
├── public/                # Static assets and icons
├── utils/                 # Build tools and utilities
└── build/                 # Build output directory
```

## 🔧 Configuration

### Extension Toggle

You can enable/disable the extension from the popup. When disabled, all flags are removed from the page.

### Cache Management

- Location data is cached for 30 days
- Expired entries are automatically cleaned up
- Null locations (no location found) are cached with shorter TTL to allow retries

### Rate Limiting

The extension automatically handles Twitter API rate limits:

- Queues requests when rate limited
- Waits for rate limit reset before retrying
- Limits concurrent requests to avoid hitting limits

## 🏗️ Building for Production

1. Build the extension:

```bash
bun build
```

2. Or use the build script:

```bash
bash build.sh
```

This will create a versioned zip file ready for distribution.

## 🔒 Privacy

- All data is stored locally in your browser
- No data is sent to external servers (except X's API for location data)
- Location data is only fetched when viewing profiles
- Cache is stored locally and never shared

## ⚠️ Limitations

- Requires X (Twitter) account login to access profile data
- Subject to X API rate limits
- Location data depends on users filling their About section
- Some countries may not have flag emoji support

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

### Core Technologies

- [Vite](https://vitejs.dev/) - Next generation frontend tooling
- [React](https://reactjs.org/) - A JavaScript library for building user interfaces
- [TypeScript](https://www.typescriptlang.org/) - JavaScript with syntax for types
- [TailwindCSS](https://tailwindcss.com/) - A utility-first CSS framework
- [Chrome Extensions Documentation](https://developer.chrome.com/docs/extensions/)

### Inspiration

This project is built using the Extension Boilerplate template, which provides a solid foundation for Chrome extension development with modern tooling.
