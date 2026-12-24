import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
const v = (JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string }).version;
export default defineConfig(({ command }) => ({ base: './', plugins: [react()], define: { __BUILD__: JSON.stringify(process.env.WB_BUILD ?? 'development'), __VERSION__: JSON.stringify(v) }, server: { host: '127.0.0.1', port: 5199, strictPort: true }, preview: { host: '127.0.0.1', port: 5198, strictPort: true }, worker: { format: 'es' }, optimizeDeps: { exclude: ['manifold-3d', 'occt-import-js'] }, build: { target: 'chrome140', assetsInlineLimit: 0, chunkSizeWarningLimit: 4000, sourcemap: false, emptyOutDir: true, ...(command === 'build' ? {} : {}) } }));
