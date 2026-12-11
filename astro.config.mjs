import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';
import { SITE_CONFIG } from './src/config/site.ts';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || SITE_CONFIG.url,
  trailingSlash: 'ignore',
  output: 'static',
  integrations: [react(), mdx()],
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['three', '@react-three/fiber', '@react-three/drei'],
    },
  },
});
