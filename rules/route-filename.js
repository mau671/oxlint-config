/**
 * Enforces lowercase, hyphen-free, dot-free route filenames.
 * Configure target directories via options.targets.
 */

const STATIC_SEGMENT = /^[a-z0-9_]+$/
const PARAM_SEGMENT = /^\$[A-Za-z0-9_]+$/

const DEFAULT_TARGETS = [
  { dir: '/apps/web/src/routes/', extensions: ['.tsx', '.ts'], params: true },
  { dir: '/apps/api/src/routes/', extensions: ['.ts'], params: false },
]

function normalizePath(filename) {
  return filename.replaceAll('\\', '/')
}

function matchTarget(path, targets) {
  return targets.find((candidate) => {
    const idx = path.indexOf(candidate.dir)
    if (idx === -1) return false
    return candidate.extensions.some((ext) => path.endsWith(ext))
  })
}

function segmentsFor(path, target) {
  const rest = path.slice(path.indexOf(target.dir) + target.dir.length)
  const extension = target.extensions.find((ext) => rest.endsWith(ext))
  return extension ? rest.slice(0, -extension.length).split('/') : null
}

export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'Route filenames must be lowercase without hyphens or dots',
    },
    schema: [
      {
        type: 'object',
        properties: {
          targets: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                dir: { type: 'string' },
                extensions: { type: 'array', items: { type: 'string' } },
                params: { type: 'boolean' },
              },
              required: ['dir', 'extensions'],
              additionalProperties: false,
            },
          },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const opts = context.options?.[0] ?? {}
    const targets = opts.targets ?? DEFAULT_TARGETS
    const path = normalizePath(context.filename ?? context.getFilename?.() ?? '')
    const target = matchTarget(path, targets)

    if (!target) return {}

    const segments = segmentsFor(path, target)
    if (!segments) return {}

    return {
      Program(node) {
        for (const segment of segments) {
          const isParam = segment.startsWith('$')
          const valid = isParam
            ? Boolean(target.params) && PARAM_SEGMENT.test(segment)
            : STATIC_SEGMENT.test(segment)

          if (valid) continue

          context.report({
            node,
            message: isParam
              ? `Route param "${segment}" must use $camelCase without hyphens or dots.`
              : `Route segment "${segment}" must be lowercase without hyphens or dots.`,
          })
        }
      },
    }
  },
}
