import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// base './' — сайт работает из подпапки GitHub Pages (/educational-website/)
export default defineConfig({ plugins: [preact()], base: './', build: { outDir: 'dist', sourcemap: false } });
