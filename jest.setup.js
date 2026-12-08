/* eslint-env jest */
// Configuración global de Jest: mocks de módulos nativos y servicios externos
// que las pruebas de las HU (carpeta test/) dan por hecho.

// AsyncStorage es un módulo nativo: en Jest no existe, se usa su mock oficial
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Safe area: sin un Provider real, useSafeAreaInsets() fallaría
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default
);

// Router falso compartido: las pruebas lo leen con (global as any).mockRouter
global.mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  navigate: jest.fn(),
  back: jest.fn(),
  canGoBack: jest.fn(() => true),
  setParams: jest.fn(),
};

jest.mock('expo-router', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return {
    useRouter: () => global.mockRouter,
    router: global.mockRouter,
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: jest.fn(),
    Link: ({ children, href, ...props }) => React.createElement(Text, props, children),
    Stack: Object.assign(({ children }) => children ?? null, { Screen: () => null }),
  };
});

// Supabase falso: ninguna prueba toca la red. Cada función es un jest.fn()
// para que las pruebas definan su respuesta con mockResolvedValue/mockReturnValue
jest.mock('@/supabase', () => ({
  supabase: {
    auth: {
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
      signInWithOAuth: jest.fn(),
      signOut: jest.fn(async () => ({ error: null })),
      getUser: jest.fn(async () => ({ data: { user: null }, error: null })),
      getSession: jest.fn(async () => ({ data: { session: null }, error: null })),
      setSession: jest.fn(),
      exchangeCodeForSession: jest.fn(),
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } },
      })),
    },
    from: jest.fn(),
    storage: { from: jest.fn() },
  },
}));
