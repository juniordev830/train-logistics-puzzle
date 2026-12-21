import { createRequire } from 'node:module';
import { defineConfig } from 'vite';

const require = createRequire(import.meta.url);

export default defineConfig({
  resolve: {
    alias: [{ find: /^phaser$/, replacement: require.resolve('phaser/dist/phaser-arcade-physics.js') }],
  },
});
