import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { firebase } from './src/cloud/config.js'

/*
 * The pop-up cards (public/card) are a static page outside the React app. This hands them the same Firebase
 * settings the app uses, as /card/config.js, so the web key only lives in src/cloud/config.js.
 */
function cardConfig() {
  const databaseURL = process.env.VITE_MUSEUM_DATABASE_URL || 'https://otagastudio-default-rtdb.asia-southeast1.firebasedatabase.app'
  const body = () => `window.OTAGA_CARD = ${JSON.stringify({ apiKey: firebase.apiKey || '', databaseURL })};\n`
  return {
    name: 'card-config',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url || '').split('?')[0]
        if (path === '/card/config.js') {
          res.setHeader('Content-Type', 'text/javascript')
          res.end(body())
          return
        }
        // Firebase Hosting serves /card/ from public/card/index.html; do the same while developing
        if (path === '/card' || path === '/card/') req.url = '/card/index.html' + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '')
        next()
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'card/config.js', source: body() })
    },
  }
}

export default defineConfig({
  plugins: [react(), cardConfig()],
})
