# @mau671/oxlint-config

Preset compartido de Oxlint que extiende [`@cloudflare/oxlint-config`](https://github.com/cloudflare/oxlint-config) y agrega reglas propias (`mau671/rest-paths` y `mau671/route-filename`) en un solo paquete.

## Requisitos

- Node.js **22.18+** (en 22.x) o **24+**
- `oxlint@^1.97.0` y `tsrs@^7.1.0`

## Instalación

```bash
pnpm add -D github:mau671/oxlint-config oxlint oxfmt tsrs
```

## Uso

En `oxlint.config.ts`:

```ts
import preset from '@mau671/oxlint-config'
import { defineConfig } from 'oxlint'

export default defineConfig({
  extends: [preset],
  env: preset.env,
  // Deja typeCheck: false si corres `tsrs --noEmit` en un script `typecheck` aparte.
  options: { typeAware: true, typeCheck: false },
  ignorePatterns: [...preset.ignorePatterns],
  rules: {
    // `mau671/rest-paths` ya viene activa por defecto.
    // Activa `mau671/route-filename` cuando el repo use rutas por archivo:
    'mau671/route-filename': [
      'error',
      {
        targets: [
          { dir: '/apps/web/src/routes/', extensions: ['.tsx', '.ts'], params: true },
          { dir: '/apps/api/src/routes/', extensions: ['.ts'], params: false },
        ],
      },
    ],
  },
})
```

## Reglas incluidas

- Todo lo de `@cloudflare/oxlint-config` (reglas anti-slop, seguridad de tipos, promesas, imports de solo tipos).
- `mau671/rest-paths` (`error` por defecto): revisa literales de ruta en llamadas `get`, `post`, `put`, `patch`, `delete`, `all` y `route`. Bloquea mayúsculas, guiones, puntos, prefijos por audiencia (`/admin`, `/public`, `/panel`, `/internal`) y segmentos de prueba (`/test`, `/demo`, `/mock`, `/debug`, `/sample`, `/temp`, `/seed`, `/whoami`, etc.).
  - Opciones: `{ allowUnderscore?: boolean, forbiddenPrefixes?: string[], forbiddenSegments?: string[] }`.
- `mau671/route-filename` (`off` por defecto): revisa que los nombres de archivo de ruta vayan en minúsculas, sin guiones ni puntos.
  - Opciones: `{ targets: [{ dir: string, extensions: string[], params?: boolean }] }`.

## Pruebas

```bash
pnpm test
```
