'use client';

import { useEffect, useRef, useState } from 'react';

const JSAPI = 'https://www.google.com/books/jsapi.js';

// The Google Books Embedded Viewer is a global-script API, not an npm package,
// so it gets loaded once and cached on window.
let loaderPromise = null;

function loadViewerApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.google?.books?.DefaultViewer) return Promise.resolve(window.google.books);
  if (loaderPromise) return loaderPromise;

  // api.js swaps out the whole google.books object once it lands, which drops
  // setOnLoadCallback before it can fire. Polling for DefaultViewer is the only
  // signal that survives that swap.
  function waitForViewer() {
    return new Promise((resolve, reject) => {
      const deadline = 10000;
      const step = 50;
      let waited = 0;
      const tick = () => {
        if (window.google?.books?.DefaultViewer) {
          resolve(window.google.books);
          return;
        }
        waited += step;
        if (waited >= deadline) {
          reject(new Error('Viewer API timed out.'));
          return;
        }
        setTimeout(tick, step);
      };
      tick();
    });
  }

  loaderPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${JSAPI}"]`);

    const bootstrap = () => {
      if (!window.google?.books) {
        reject(new Error('Viewer API missing after load.'));
        return;
      }
      // load() pulls api.js; it is a no-op once api.js has already replaced it.
      window.google.books.load?.();
      waitForViewer().then(resolve, reject);
    };

    if (existing) {
      bootstrap();
      return;
    }

    const script = document.createElement('script');
    script.src = JSAPI;
    script.async = true;
    script.addEventListener('load', bootstrap, { once: true });
    script.addEventListener('error', () => reject(new Error('Viewer API failed to load.')), {
      once: true,
    });
    document.head.appendChild(script);
  }).catch((err) => {
    loaderPromise = null;
    throw err;
  });

  return loaderPromise;
}

/**
 * Mounts Google's page-flipping preview for a volume.
 * `identifier` is an ISBN (preferred) or a Google Books volume id.
 */
export default function EmbeddedViewer({ identifier, previewLink }) {
  const hostRef = useRef(null);
  const [state, setState] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    setState('loading');

    loadViewerApi()
      .then((books) => {
        if (cancelled || !hostRef.current) return;
        hostRef.current.innerHTML = '';
        const viewer = new books.DefaultViewer(hostRef.current);
        viewer.load(
          identifier,
          () => !cancelled && setState('unavailable'),
          () => !cancelled && setState('ready'),
        );
      })
      .catch(() => !cancelled && setState('unavailable'));

    return () => {
      cancelled = true;
    };
  }, [identifier]);

  return (
    <div className="rounded-md border border-edge bg-white">
      <div
        ref={hostRef}
        className={`h-[420px] w-full ${state === 'ready' ? '' : 'hidden'}`}
        aria-label="Book preview"
      />
      {state !== 'ready' && (
        <div className="flex h-[420px] flex-col items-center justify-center gap-2 px-6 text-center text-sm text-muted">
          {state === 'loading' ? (
            <p>Opening preview…</p>
          ) : (
            <>
              <p>No readable preview for this edition.</p>
              {previewLink && (
                <a
                  className="underline hover:no-underline"
                  href={previewLink}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open it on Google Books
                </a>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
