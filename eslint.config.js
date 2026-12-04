const expo = require('eslint-config-expo/flat');

module.exports = [
  ...expo,
  { ignores: ['node_modules/**', '.expo/**', '.vercel/**', 'dist/**', 'web-build/**', 'coverage/**'] },
  { rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_' }] } },
  {
    files: ['src/components/**/*.js', 'src/screens/InsightsScreen.js', 'src/screens/TasksScreen.js'],
    // These existing Reanimated screens use shared values and effect-driven form state.
    rules: {
      'react-hooks/immutability': 'off',
      'react-hooks/set-state-in-effect': 'off',
    },
  },
];
