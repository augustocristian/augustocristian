import { defineConfig } from 'astro/config';
import citeBib from './src/integrations/cite-bib.mjs';

export default defineConfig({
  site: 'https://www.augustocristian.es',
  trailingSlash: 'always',
  // Keep classic HTML whitespace collapsing — Astro 7's new 'jsx' default
  // strips the space between adjacent inline elements (icon + label buttons).
  compressHTML: true,
  integrations: [citeBib()],
  vite: {
    build: {
      // The one stylesheet is emitted as _astro/site.<hash>.css (Vite would name it after its first importer).
      rolldownOptions: {
        output: {
          assetFileNames: (asset) => (asset.names?.some((n) => n.endsWith('.css')) ? '_astro/site.[hash][extname]' : '_astro/[name].[hash][extname]'),
        },
      },
    },
  },
});
