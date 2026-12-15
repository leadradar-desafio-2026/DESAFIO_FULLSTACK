import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Valores solo para los tests. El límite de login se prueba aparte (test/loginLimit.test.js)
    env: { LOGIN_MAX_ATTEMPTS: '1000' },
  },
});
