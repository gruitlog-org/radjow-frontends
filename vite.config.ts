import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { CONTENT_SECURITY_POLICY } from './worker/csp.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// `npm run dev` (hot reload, port 5173) takes its data from the local
// gruitlog-bff: sign in there first (http://localhost:8887), the cookie is for
// localhost as a whole. The bff only accepts changes from its own address.
const BFF = 'http://localhost:8887'
const bff = { target: BFF, headers: { Origin: BFF } }

// One page per screen, each its own bundle: the phone in the brewhouse never
// loads the console's code. A new screen: its name here, <name>.html (copy
// brew.html), src/apps/<name>/, and its address in gruitlog-bff (src/index.ts).
const APPS = ['admin', 'brew', 'login-prompt'] as const

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // `vite preview` (the end-to-end tests) sends the policy the Worker sends.
    // Not the dev server: its hot reload injects inline script.
    {
      name: 'screens-policy',
      configurePreviewServer(server) {
        server.middlewares.use((_req, res, next) => {
          res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY)
          next()
        })
      },
    },
  ],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: { proxy: { '/api': bff, '/whoami': bff, '/version': bff } },
  build: { rollupOptions: { input: Object.fromEntries(APPS.map((name) => [name, path.resolve(__dirname, `${name}.html`)])) } },
})
