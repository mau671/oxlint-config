/**
 * Checks string literal route paths in HTTP router calls (Hono, Express, etc.).
 * Blocks hyphens, dots, uppercase characters, audience prefixes, and
 * placeholder/demo segments.
 */

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'all', 'route'])
const DEFAULT_PREFIXES = ['admin', 'public', 'panel', 'internal']
const DEFAULT_FORBIDDEN_SEGMENTS = [
  'test',
  'tests',
  'demo',
  'mock',
  'mocks',
  'debug',
  'sample',
  'samples',
  'temp',
  'tmp',
  'seed',
  'sandbox',
  'playground',
  'whoami',
]

function isParamSegment(segment) {
  return (
    segment === '*' ||
    segment.startsWith(':') ||
    segment.startsWith('$') ||
    (segment.startsWith('{') && segment.endsWith('}'))
  )
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce clean lowercase REST path literals without slop segments',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowUnderscore: { type: 'boolean' },
          forbiddenPrefixes: { type: 'array', items: { type: 'string' } },
          forbiddenSegments: { type: 'array', items: { type: 'string' } },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const opts = context.options?.[0] ?? {}
    const staticPattern = opts.allowUnderscore ? /^[a-z0-9_]+$/ : /^[a-z0-9]+$/
    const forbiddenPrefixes = new Set(opts.forbiddenPrefixes ?? DEFAULT_PREFIXES)
    const forbiddenSegments = new Set(opts.forbiddenSegments ?? DEFAULT_FORBIDDEN_SEGMENTS)

    return {
      CallExpression(node) {
        const callee = node.callee
        if (
          callee?.type !== 'MemberExpression' ||
          callee.computed ||
          callee.property?.type !== 'Identifier' ||
          !HTTP_METHODS.has(callee.property.name)
        ) {
          return
        }

        const firstArg = node.arguments?.[0]
        if (firstArg?.type !== 'Literal' || typeof firstArg.value !== 'string') return

        const rawPath = firstArg.value
        if (!rawPath.startsWith('/')) return

        const segments = rawPath.split('/').filter(Boolean)
        for (let i = 0; i < segments.length; i += 1) {
          const segment = segments[i]

          if (isParamSegment(segment)) {
            if (segment.includes('-') || segment.includes('.')) {
              context.report({
                node: firstArg,
                message: `Route parameter "${segment}" must not contain hyphens or dots.`,
              })
            }
            continue
          }

          if (!staticPattern.test(segment)) {
            context.report({
              node: firstArg,
              message: `Route segment "${segment}" in "${rawPath}" must be lowercase without hyphens or dots.`,
            })
            continue
          }

          if (i === 0 && forbiddenPrefixes.has(segment)) {
            context.report({
              node: firstArg,
              message: `Avoid audience prefix "/${segment}" in "${rawPath}". Enforce access via session role and permissions.`,
            })
            continue
          }

          if (forbiddenSegments.has(segment)) {
            context.report({
              node: firstArg,
              message: `Forbidden placeholder segment "${segment}" in "${rawPath}". Remove speculative or demo routes.`,
            })
          }
        }
      },
    }
  },
}
