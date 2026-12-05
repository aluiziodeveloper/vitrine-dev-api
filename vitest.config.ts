import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    coverage: {
      // Every file of the app counts, even one that no test imports.
      include: ['src/**/*.ts'],
      // Generated code and the test doubles are not the app.
      exclude: ['src/generated/**', 'src/**/*.fake.ts', 'src/**/*.spec.ts'],
      // D11: the business rules live in the services; below 80%, the run fails.
      thresholds: {
        'src/**/*.service.ts': {
          statements: 80,
          branches: 80,
          functions: 80,
          lines: 80,
        },
      },
    },
  },
});
