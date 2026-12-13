import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 4210, strictPort: true },
  test: { include: ['test/**/*.test.ts'] },
});
