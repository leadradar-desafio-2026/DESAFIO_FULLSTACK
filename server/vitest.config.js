import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Valores solo para los tests: no son secretos reales
    env: { JWT_SECRET: 'clave-solo-para-tests-1234567890', JWT_EXPIRES_IN: '1h' },
  },
});
