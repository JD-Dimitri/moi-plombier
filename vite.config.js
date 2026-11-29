import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { buildHead, buildNoscript, buildSitemap, buildRobots } from './src/config/head.js'

/**
 * Plugin maison : injecte dans index.html les meta / Open Graph / geo / Schema.org
 * calculés depuis src/config/site.js, et génère sitemap.xml + robots.txt dans dist/.
 * → une seule source de vérité pour les infos de l'entreprise.
 */
function sitePlugin() {
  return {
    name: 'moi-plombier-site',
    transformIndexHtml(html) {
      // Les repères START/END permettent au serveur de réécrire ces blocs quand le
      // SUPER_ADMIN modifie les contenus (server/admin.js), sans rebuild.
      return html
        .replace('<!--SITE_HEAD-->', `<!--SITE_HEAD:START-->\n${buildHead()}\n    <!--SITE_HEAD:END-->`)
        .replace('<!--SITE_NOSCRIPT-->', `<!--SITE_DATA:START-->\n${buildNoscript()}\n    <!--SITE_DATA:END-->`)
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/sitemap.xml') { res.setHeader('Content-Type', 'application/xml'); return res.end(buildSitemap()) }
        if (req.url === '/robots.txt') { res.setHeader('Content-Type', 'text/plain'); return res.end(buildRobots()) }
        next()
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap() })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: buildRobots() })
    },
  }
}

export default defineConfig({
  plugins: [react(), sitePlugin()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3001' },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
