// Testes unitários. Cobrem a lógica pura (disponibilidade de horários, webhook),
// por isso rodam em ambiente Node simples, sem precisar de emulador.
module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/__tests__/**/*.test.ts', '**/__tests__/**/*.test.tsx'],
  testPathIgnorePatterns: ['/node_modules/', '/android/', '/ios/', '/dist/'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@brands/(.*)$': '<rootDir>/brands/$1',
  },
};
