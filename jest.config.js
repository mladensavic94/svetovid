module.exports = {
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.js$': 'babel-jest',
  },
  testMatch: ['**/tests/unit/**/*.test.js'],
  moduleNameMapper: {
    '^../shared/(.*)$': '<rootDir>/shared/$1',
    '^../../shared/(.*)$': '<rootDir>/shared/$1',
  },
};
