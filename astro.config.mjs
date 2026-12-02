import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://canclid.org',
  i18n: {
    defaultLocale: 'yue',
    locales: ['yue', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  vite: {
    build: {
      // Safari 16.0–16.3 needs min/max-width queries for the phone layout.
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16', 'ios16'],
      chunkSizeWarningLimit: 550,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'three',
                test: /node_modules[\\/]three[\\/]/,
              },
              {
                name: 'lingnan-geo',
                test: /src[\\/]data[\\/](coastline|hydrography)\.ts/,
              },
            ],
          },
        },
      },
    },
  },
});
