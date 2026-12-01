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
