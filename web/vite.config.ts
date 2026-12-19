import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function buildCspContent(apiUrl: string | undefined): string {
  const connectSources = ["'self'"];
  const trimmed = apiUrl?.trim();
  if (trimmed) {
    try {
      const origin = new URL(trimmed).origin;
      if (!connectSources.includes(origin)) {
        connectSources.push(origin);
      }
    } catch {
      // Ignore malformed VITE_API_URL when building CSP connect-src.
    }
  }

  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data:",
    `connect-src ${connectSources.join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}

function cspMetaPlugin(apiUrl: string | undefined): Plugin {
  const cspContent = buildCspContent(apiUrl);
  return {
    name: 'delulu-csp-meta',
    transformIndexHtml(html) {
      return html.replace('__CSP_CONTENT__', cspContent);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: '/delulu-detector-app/',
    build: {
      assetsInlineLimit: 0,
    },
    plugins: [react(), tailwindcss(), cspMetaPlugin(env.VITE_API_URL)],
  };
});
