import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Set `site` when the address is known, for example site: 'https://example.com'.
  integrations: [react()],
});
