import { defineConfig } from 'vite';

const proxy = { '/api': 'http://localhost:2011' };
export default defineConfig({
  server: { host: '0.0.0.0', port: 2010, strictPort: true, proxy },
  preview: { host: '0.0.0.0', port: 2010, strictPort: true, proxy },
});
