import react from '@astrojs/react';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ui.alpzen-group.ch',
  integrations: [react()],
});
