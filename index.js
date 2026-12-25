import cloudflare from '@cloudflare/oxlint-config'

/** @satisfies {import('oxlint').OxlintConfig} */
const config = {
  ...cloudflare,
  ignorePatterns: [...cloudflare.ignorePatterns, '.agents/**', 'docs/**'],
  jsPlugins: [
    ...(cloudflare.jsPlugins ?? []),
    {
      name: 'mau671',
      specifier: import.meta.resolve('./rules/index.js'),
    },
  ],
  rules: {
    ...cloudflare.rules,
    'mau671/rest-paths': 'error',
    // Enable per repository with its route directories:
    // 'mau671/route-filename': ['error', { targets: [...] }]
    'mau671/route-filename': 'off',
  },
}

export default config
