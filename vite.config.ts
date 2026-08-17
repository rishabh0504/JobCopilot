import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import fs from 'fs';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'copy-manifest-and-assets',
      closeBundle() {
        if (fs.existsSync('manifest.json')) {
          fs.copyFileSync('manifest.json', 'dist/manifest.json');
        }
        if (!fs.existsSync('dist/assets/icons')) {
          fs.mkdirSync('dist/assets/icons', { recursive: true });
        }
        if (fs.existsSync('src/assets/icons/logo.png')) {
          fs.copyFileSync('src/assets/icons/logo.png', 'dist/assets/icons/logo.png');
        }
      },
    },
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: path.resolve(__dirname, 'src/popup/index.html'),
        print: path.resolve(__dirname, 'src/print/index.html'),
        'service-worker': path.resolve(__dirname, 'src/background/service-worker.ts'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'service-worker') {
            return 'src/background/service-worker.js';
          }
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('pdfjs-dist')) {
              return 'pdfjs-vendor';
            }
            if (id.includes('mammoth')) {
              return 'mammoth-vendor';
            }
            if (id.includes('react-markdown') || id.includes('remark-gfm') || id.includes('unified') || id.includes('micromark') || id.includes('rehype')) {
              return 'markdown-vendor';
            }
            if (id.includes('lucide-react')) {
              return 'icons-vendor';
            }
            if (id.includes('zod')) {
              return 'zod-vendor';
            }
            if (id.includes('cheerio')) {
              return 'cheerio-vendor';
            }
            if (id.includes('react') || id.includes('react-dom') || id.includes('@base-ui')) {
              return 'react-vendor';
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 500,
  },
});
