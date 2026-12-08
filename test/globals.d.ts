// Tipos de los globales que usan las pruebas. `global` existe en Jest (Node),
// pero la app no carga @types/node, así que se declara aquí.
// mockRouter lo define jest.setup.js.
declare var global: typeof globalThis & {
  mockRouter: Record<'push' | 'replace' | 'navigate' | 'back' | 'canGoBack' | 'setParams', jest.Mock>;
};
