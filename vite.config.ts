import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {transformSync} from 'esbuild';
import fs from 'fs';
import JavaScriptObfuscator from 'javascript-obfuscator';
import path from 'path';
import {defineConfig, type Plugin} from 'vite';

const LIGHT_OBFUSCATION_OPTIONS = {
  compact: true,
  controlFlowFlattening: false,
  deadCodeInjection: false,
  debugProtection: false,
  disableConsoleOutput: false,
  identifierNamesGenerator: 'hexadecimal' as const,
  log: false,
  numbersToExpressions: false,
  renameGlobals: false,
  selfDefending: false,
  simplify: true,
  splitStrings: false,
  stringArray: true,
  stringArrayCallsTransform: false,
  stringArrayEncoding: ['base64'] as ('base64')[],
  stringArrayIndexShift: true,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  stringArrayWrappersCount: 1,
  stringArrayWrappersChainedCalls: false,
  stringArrayThreshold: 0.35,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
  target: 'browser' as const,
};

function lightProductionObfuscatorPlugin(): Plugin {
  return {
    name: 'reel-studio-light-obfuscator',
    apply: 'build',
    generateBundle(_options, bundle) {
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type === 'chunk' && fileName.endsWith('.js') && !fileName.endsWith('sw.js')) {
          const result = JavaScriptObfuscator.obfuscate(chunk.code, LIGHT_OBFUSCATION_OPTIONS);
          chunk.code = result.getObfuscatedCode();
        }
      }
    },
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs: string, code: string) => {
          // Never touch external scripts (e.g. GoatCounter), module scripts, or tiny head bootstrap scripts
          if (/\bsrc\s*=/i.test(attrs) || /\bdata-goatcounter\s*=/i.test(attrs) || /\btype\s*=\s*["']module["']/i.test(attrs)) {
            return full;
          }
          if (!code || code.trim().length < 2000) {
            return full;
          }
          const minified = transformSync(code, {
            minify: true,
            target: 'es2015',
            loader: 'js',
          }).code;
          const obfuscated = JavaScriptObfuscator.obfuscate(minified, LIGHT_OBFUSCATION_OPTIONS).getObfuscatedCode();
          return `<script${attrs}>${obfuscated}</script>`;
        });
      },
    },
  };
}

export default defineConfig(() => {
  return {
    base: './',
    build: {
      minify: 'esbuild' as const,
      cssMinify: true,
      sourcemap: false,
    },
    plugins: [
      react(),
      tailwindcss(),
      lightProductionObfuscatorPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build' as const,
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
