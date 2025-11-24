import { useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import extensionEnabledStorage from '@/shared/storages/extensionEnabledStorage';
import locationModeStorage, {
  LocationProcessingMode,
} from '@/shared/storages/locationModeStorage';
import rateLimitStorage from '@/shared/storages/rateLimitStorage';

export default function Main() {
  // Always popup mode - no injected UI
  const logoUrl = '/logo.png';
  const containerRef = useRef<HTMLDivElement>(null);

  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<LocationProcessingMode>('hover');
  const [resumeAt, setResumeAt] = useState<number>(0);

  // Load + subscribe to toggle state
  useEffect(() => {
    let unsub: (() => void) | undefined;

    extensionEnabledStorage
      .get()
      .then((state) => setEnabled(state))
      .finally(() => setLoading(false));

    locationModeStorage
      .get()
      .then((storedMode) => setMode(storedMode))
      .catch(() => {});

    rateLimitStorage
      .get()
      .then((timestamp) => setResumeAt(timestamp))
      .catch(() => {});

    unsub = extensionEnabledStorage.subscribe(() => {
      extensionEnabledStorage
        .get()
        .then((state) => setEnabled(state))
        .catch(() => {});
    });

    const unsubMode = locationModeStorage.subscribe(() => {
      locationModeStorage
        .get()
        .then((storedMode) => setMode(storedMode))
        .catch(() => {});
    });

    const unsubRate = rateLimitStorage.subscribe(() => {
      rateLimitStorage
        .get()
        .then((timestamp) => setResumeAt(timestamp))
        .catch(() => {});
    });

    return () => {
      unsub?.();
      unsubMode?.();
      unsubRate?.();
    };
  }, []);

  // Swallow noisy "Extension context invalidated" rejections (common during reloads)
  useEffect(() => {
    const handler = (event: PromiseRejectionEvent) => {
      const msg = String(event.reason || '');
      if (msg.includes('Extension context invalidated')) {
        event.preventDefault();
      }
    };
    window.addEventListener('unhandledrejection', handler);
    return () => window.removeEventListener('unhandledrejection', handler);
  }, []);

  const statusLabel = useMemo(
    () => (enabled ? 'Enabled' : 'Disabled'),
    [enabled],
  );

  const statusTone = enabled
    ? 'text-neutral-900 bg-white border-sky-200 shadow-[0_8px_24px_rgba(56,189,248,0.12)] dark:text-neutral-50 dark:bg-neutral-900 dark:border-sky-900/40'
    : 'text-neutral-600 bg-neutral-50 border-neutral-200 dark:text-neutral-400 dark:bg-neutral-900/70 dark:border-neutral-800';

  const handleToggle = async (event?: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const next = event ? event.target.checked : !enabled;
      setEnabled(next);
      await extensionEnabledStorage.set(next);

      // Notify active tab when in popup
      if (chrome?.tabs?.query) {
        const [tab] = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (tab?.id) {
          chrome.tabs
            .sendMessage(tab.id, {
              type: 'extensionToggle',
              enabled: next,
            })
            .catch(() => {});
        }
      }
    } catch (error) {
      // Keep UI responsive; storage will resync if it fails
      console.error('Toggle failed', error);
    }
  };

  const handleModeChange = async (nextMode: LocationProcessingMode) => {
    try {
      setMode(nextMode);
      await locationModeStorage.set(nextMode);

      if (chrome?.tabs?.query) {
        const [tab] = await chrome.tabs.query({
          active: true,
          currentWindow: true,
        });
        if (tab?.id) {
          chrome.tabs
            .sendMessage(tab.id, { type: 'processingMode', mode: nextMode })
            .catch(() => {});
        }
      }
    } catch (error) {
      console.error('Mode update failed', error);
    }
  };

  return (
    <>
      <div className="relative h-full">
        <div
          ref={containerRef}
          className="flex h-full w-full flex-col bg-white dark:bg-neutral-950"
        >
          {/* Header */}
          <div className="flex flex-shrink-0 justify-between px-5 pt-5">
            <div className="flex items-center gap-4">
              <img
                src={logoUrl}
                alt="Extension Logo"
                className="h-11 w-11 rounded-xl object-contain"
              />
              <div>
                <h1 className="text-lg font-semibold text-sky-700 dark:text-sky-300">
                  X Profile Country Viewer
                </h1>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Show country flags on X / Twitter
                </p>
              </div>
            </div>
            <button
              className="group invisible -mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full transition-colors duration-200"
              aria-hidden="true"
            >
              <svg
                className="h-4 w-4 text-neutral-500 transition-colors duration-200 group-hover:text-rose-700"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pb-6">
            <div className="mt-4 flex-shrink-0 space-y-6">
              <div
                className={cn(
                  'flex items-center justify-between rounded-xl border px-4 py-3',
                  statusTone,
                )}
              >
                <div>
                  <p className="text-xs uppercase tracking-wide text-neutral-500">
                    Status
                  </p>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <span
                      className={cn(
                        'h-2.5 w-2.5 rounded-full',
                        enabled ? 'bg-sky-500' : 'bg-neutral-400',
                      )}
                    />
                    <span>{statusLabel}</span>
                  </div>
                </div>
                <label
                  className={cn(
                    'group relative inline-flex h-7 w-14 cursor-pointer select-none items-center rounded-full transition-colors duration-200 ease-in-out backdrop-blur',
                    enabled
                      ? 'bg-gradient-to-r from-sky-500 to-sky-600 shadow-[0_10px_24px_rgba(56,189,248,0.35)] dark:from-sky-400 dark:to-sky-500'
                      : 'bg-neutral-300 dark:bg-neutral-700',
                    loading && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={handleToggle}
                    disabled={loading}
                    className="sr-only"
                    role="switch"
                    aria-checked={enabled}
                  />
                  {/* Thumb */}
                  <span
                    className={cn(
                      'absolute flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-lg transition-transform duration-200 ease-in-out dark:bg-neutral-100',
                      enabled ? 'translate-x-[30px]' : 'translate-x-0.5',
                    )}
                  >
                    {/* Enabled icon inside thumb */}
                    <svg
                      aria-label="enabled"
                      className={cn(
                        'h-3.5 w-3.5 text-sky-600 transition-all duration-200',
                        enabled ? 'scale-100 opacity-100' : 'scale-0 opacity-0',
                      )}
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                    >
                      <g
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        strokeWidth="3"
                        stroke="currentColor"
                      >
                        <path d="M20 6 9 17l-5-5"></path>
                      </g>
                    </svg>
                    {/* Disabled icon inside thumb */}
                    <svg
                      aria-label="disabled"
                      className={cn(
                        'absolute h-3.5 w-3.5 text-neutral-400 transition-all duration-200',
                        enabled ? 'scale-0 opacity-0' : 'scale-100 opacity-100',
                      )}
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </span>
                </label>
              </div>

              {resumeAt > Date.now() && (
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 shadow-sm dark:border-amber-800/60 dark:bg-amber-900/50 dark:text-amber-100">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span>Too many requests. Paused for 1 minute.</span>
                </div>
              )}

              <div className="rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-800 shadow-sm dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-500">
                      Processing mode
                    </p>
                    <p className="text-sm font-semibold">
                      {mode === 'hover'
                        ? 'On hover'
                        : 'Visible area (with throttling)'}
                    </p>
                  </div>
                  <select
                    className="rounded-lg border border-neutral-200 bg-white px-2 py-1 text-xs text-neutral-800 shadow-sm dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
                    value={mode}
                    onChange={(e) =>
                      handleModeChange(e.target.value as LocationProcessingMode)
                    }
                  >
                    <option value="hover">On hover</option>
                    <option value="visible">Visible area</option>
                  </select>
                </div>
                <p className="leading-relaxed text-xs text-neutral-500 dark:text-neutral-500">
                  Hover mode sends a request only when you hover a username.
                  Visible mode processes only cards in view; requests are queued
                  at 5 second intervals to avoid rate limits.
                </p>
              </div>
            </div>

            <div className="mt-auto flex-shrink-0 pt-4 text-xs text-neutral-500">
              <a
                href="https://x.com/ibrahimuzn"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-neutral-700 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-neutral-100"
              >
                <span>Built by Ibrahim Uzun</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
