import globals from 'globals';

export default [
  { ignores: ['dist/**','node_modules/**','artifacts/**','assets/**','public/**'] },
  { files: ['src/**/*.js'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.browser, ...globals.es2024 } }, rules: { 'no-undef':'error','no-unreachable':'error','no-constant-condition':'error','no-debugger':'error','no-unused-vars':['warn',{argsIgnorePattern:'^_',varsIgnorePattern:'^_',caughtErrors:'none'}] } },
  { files: ['scripts/**/*.mjs','tests/**/*.mjs','vite.config.js','eslint.config.js','lighthouserc.cjs'], languageOptions: { ecmaVersion:'latest', sourceType:'module', globals:{...globals.node,...globals.browser,...globals.es2024} }, rules:{'no-undef':'error','no-unreachable':'error','no-constant-condition':'error','no-debugger':'error','no-unused-vars':['warn',{argsIgnorePattern:'^_',varsIgnorePattern:'^_',caughtErrors:'none'}]} },
  { files: ['lighthouserc.cjs'], languageOptions: { sourceType:'commonjs' } },
];
