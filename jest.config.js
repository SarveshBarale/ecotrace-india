/** @type {import('jest').Config} */
const config = {
  coverageProvider: "v8",
  testEnvironment: "jsdom",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  transform: {
    "^.+\\.(ts|tsx)$": ["ts-jest", {
      tsconfig: {
        jsx: "react",
        strict: false,
        noUncheckedIndexedAccess: false,
        exactOptionalPropertyTypes: false,
        noImplicitReturns: false,
        esModuleInterop: true,
        resolveJsonModule: true,
        moduleResolution: "node",
      }
    }],
  },
  testMatch: [
    "**/__tests__/**/*.{ts,tsx}",
    "**/*.{spec,test}.{ts,tsx}",
  ],
  collectCoverageFrom: [
    "src/lib/utils/**/*.{ts,tsx}",
    "!src/**/*.d.ts",
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 88,
      lines: 90,
      statements: 90,
    },
  },
};

module.exports = config;
