import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [{
    name: 'normalize-angular-test-includes',
    enforce: 'post',
    config(config) {
      if (Array.isArray(config.test?.include)) {
        config.test.include = config.test.include.map((entry) => path.relative(process.cwd(), entry).replaceAll('\\', '/'));
      }
    }
  }],
  test: {
    pool: 'threads',
  },
});
