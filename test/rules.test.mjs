import assert from 'node:assert/strict'
import test from 'node:test'
import plugin from '../rules/index.js'

function checkPath(path, options = [], method = 'get') {
  const messages = []
  const visitor = plugin.rules['rest-paths'].create({
    options,
    report: ({ message }) => messages.push(message),
  })
  visitor.CallExpression({
    callee: {
      type: 'MemberExpression',
      computed: false,
      property: { type: 'Identifier', name: method },
    },
    arguments: [{ type: 'Literal', value: path }],
  })
  return messages
}

function checkFile(filename, options = []) {
  const messages = []
  const visitor = plugin.rules['route-filename'].create({
    filename,
    options,
    report: ({ message }) => messages.push(message),
  })
  visitor.Program?.({})
  return messages
}

test('rest-paths accepts clean lowercase REST paths', () => {
  assert.deepEqual(checkPath('/users'), [])
  assert.deepEqual(checkPath('/users/:id'), [])
  assert.deepEqual(checkPath('/users/:id/sessions', [], 'post'), [])
  assert.deepEqual(checkPath('/health'), [])
  assert.deepEqual(checkPath('/me', [], 'patch'), [])
})

test('rest-paths rejects hyphens, uppercase, audience prefixes, and demo segments', () => {
  assert.equal(checkPath('/user-profile').length, 1)
  assert.equal(checkPath('/v1/Users').length, 1)
  assert.equal(checkPath('/admin/users').length, 1)
  assert.equal(checkPath('/public/services').length, 1)
  assert.equal(checkPath('/users/demo').length, 1)
  assert.equal(checkPath('/users/test').length, 1)
  assert.equal(checkPath('/users/:user-id').length, 1)
})

test('rest-paths supports custom options', () => {
  assert.deepEqual(checkPath('/user_profile', [{ allowUnderscore: true }]), [])
  assert.deepEqual(checkPath('/admin/users', [{ forbiddenPrefixes: [] }]), [])
  assert.equal(checkPath('/legacy/items', [{ forbiddenSegments: ['legacy'] }]).length, 1)
})

test('route-filename validates default and custom targets', () => {
  assert.deepEqual(checkFile('/repo/apps/web/src/routes/_site/index.tsx'), [])
  assert.deepEqual(checkFile('/repo/apps/web/src/routes/users/$userId.tsx'), [])
  assert.deepEqual(checkFile('/repo/apps/api/src/routes/v1/users.ts'), [])
  assert.equal(checkFile('/repo/apps/web/src/routes/auth/sign-in.tsx').length, 1)
  assert.equal(checkFile('/repo/apps/api/src/routes/v1/user-roles.ts').length, 1)
  assert.equal(checkFile('/repo/apps/api/src/routes/v1/$id.ts').length, 1)

  const custom = [{ targets: [{ dir: '/src/routes/', extensions: ['.ts'], params: true }] }]
  assert.deepEqual(checkFile('/repo/src/routes/items/$itemId.ts', custom), [])
  assert.equal(checkFile('/repo/src/routes/my-items.ts', custom).length, 1)
  assert.deepEqual(checkFile('/repo/src/lib/my-helper.ts', custom), [])
})
