import { useEffect, useRef, useState } from 'react';

const WEBCHAT_SCRIPT_URL = 'https://cdn.botframework.com/botframework-webchat/latest/webchat.js';
const tokenEndpoint = import.meta.env.VITE_COPILOT_TOKEN ?? '';

declare global {
  interface Window {
    WebChat?: {
      createDirectLine: (options: { domain?: string; token: string }) => unknown;
      createStore: (initialState: object, ...middlewares: unknown[]) => unknown;
      renderWebChat: (options: Record<string, unknown>, element: HTMLElement) => unknown;
    };
  }
}

type ChatWindowProps = {
  userId: string;
  username: string;
};

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

function getRegionalChannelSettingsUrl(endpoint: string): string | null {
  const idx = endpoint.indexOf('/powervirtualagents');
  if (idx === -1) return null;
  const environmentEndPoint = endpoint.slice(0, idx);
  const apiVersionMatch = endpoint.match(/api-version=([^&]+)/);
  const apiVersion = apiVersionMatch ? apiVersionMatch[1] : '2024-10-15';
  return `${environmentEndPoint}/powervirtualagents/regionalchannelsettings?api-version=${apiVersion}`;
}

export function ChatWindow({ userId, username }: ChatWindowProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tokenEndpoint || !containerRef.current) {
      setError('Copilot token endpoint is not configured. Set VITE_COPILOT_TOKEN in .env');
      setLoading(false);
      return;
    }

    let mounted = true;

    async function initWebChat() {
      try {
        await loadScript(WEBCHAT_SCRIPT_URL);
        if (!mounted || !containerRef.current || !window.WebChat) {
          return;
        }

        // Use same origin when token is relative – Vite proxies /api/token and /v3/directline (avoids CORS)
        const useViteProxy = tokenEndpoint.startsWith('/');
        let directLineDomain: string;

        if (useViteProxy) {
          directLineDomain = window.location.origin;
        } else {
          const regionalUrl = getRegionalChannelSettingsUrl(tokenEndpoint);
          if (regionalUrl) {
            const settingsRes = await fetch(regionalUrl);
            const settings = await settingsRes.json();
            directLineDomain = settings.channelUrlsById?.directline;
            if (!directLineDomain) {
              throw new Error('Could not get Direct Line URL from regional channel settings');
            }
          } else {
            directLineDomain = 'https://directline.botframework.com/';
          }
        }

        const tokenRes = await fetch(tokenEndpoint);
        const conversationInfo = await tokenRes.json();
        const token = conversationInfo.token ?? conversationInfo;
        const actualToken = typeof token === 'string' ? token : conversationInfo.token;
        if (!actualToken) {
          throw new Error('Token endpoint did not return a token');
        }

        // Domain must include /v3/directline so requests go to .../v3/directline/conversations (not .../conversations)
        const base = directLineDomain.replace(/\/?$/, '');
        const domain = base.endsWith('/v3/directline') ? base : `${base}/v3/directline`;
        const directLine = window.WebChat.createDirectLine({
          domain,
          token: actualToken,
        }) as { connectionStatus: number };

        const createStore = window.WebChat.createStore as (
          init: object,
          middleware: (api: { dispatch: (a: unknown) => void }) => (next: (a: unknown) => unknown) => (action: unknown) => unknown
        ) => unknown;
        const store = createStore(
          {},
          ({ dispatch }: { dispatch: (a: unknown) => void }) =>
            (next: (a: unknown) => unknown) =>
              (action: unknown) => {
                const act = action as { type?: string };
                if (act.type === 'DIRECT_LINE/CONNECT_FULFILLED') {
                  dispatch({
                    type: 'DIRECT_LINE/POST_ACTIVITY',
                    meta: { method: 'keyboard' },
                    payload: {
                      activity: {
                        channelData: { postBack: true },
                        name: 'startConversation',
                        type: 'event',
                      },
                    },
                  });
                }
                return next(action);
              }
        );

        if (!mounted || !containerRef.current) return;

        window.WebChat.renderWebChat(
          {
            directLine,
            userID: userId,
            username,
            locale: 'en-US',
            store,
            styleOptions: {
              accent: '#0078D4',
              backgroundColor: '#1e293b',
              bubbleBackground: '#334155',
              bubbleFromUserBackground: '#2563eb',
              bubbleTextColor: '#f1f5f9',
              bubbleFromUserTextColor: '#ffffff',
              sendBoxBackground: '#1e293b',
              sendBoxTextColor: '#f1f5f9',
            },
          },
          containerRef.current
        );
        setError(null);
      } catch (err) {
        const rawMessage = err instanceof Error ? err.message : 'Failed to load Copilot chat';
        const isFetchFailed = /fetch|network|failed to fetch/i.test(rawMessage);
        const message = isFetchFailed
          ? 'Cannot reach the token server. Run "npm start" so both the token server and the app run (or run "npm run token-server" in another terminal).'
          : rawMessage;
        console.error('[ChatWindow]', err);
        setError(message);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initWebChat();
    return () => {
      mounted = false;
    };
  }, [userId, username]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-900">
      <div className="flex-1 min-h-0 overflow-hidden relative" role="region" aria-label="Chat" style={{ minHeight: 300 }}>
        {/* Container always in DOM with size so Web Chat can render; overlay covers it until ready */}
        <div ref={containerRef} className="h-full w-full webchat-container" style={{ minHeight: 300 }} />
        {loading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900">
            <p className="text-slate-400">Loading chat…</p>
          </div>
        )}
        {error && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900 p-4">
            <div className="max-w-md rounded-lg bg-slate-800 border border-slate-600 p-4 text-center">
              <p className="text-red-400 font-medium">Could not load Copilot</p>
              <p className="text-slate-400 text-sm mt-2">{error}</p>
              <p className="text-slate-500 text-xs mt-3">
                Use VITE_COPILOT_TOKEN=/api/token and run <strong>npm start</strong>. In Copilot Studio set the agent to <strong>No authentication</strong> (Settings → Security → Authentication) so the Web channel works; the app already signs users in and passes their identity.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
