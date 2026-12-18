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
      // Each file on its own (perFile): an average could hide a service with no test.
      thresholds: {
        perFile: true,
        'src/**/!(prisma).service.ts': {
          statements: 80,
          functions: 80,
          lines: 80,
          // The design:paramtypes metadata of each @Injectable() class with
          // dependencies is a "typeof X === 'function' ? X : Object" the tests
          // never take: in a service with no if, it is half of the branches.
          branches: 50,
        },
      },
    },
  },
});
