// Copie les modules partagés front ↔ serveur dans server/shared/ (généré, non versionné).
// Lancé automatiquement par « npm run build », « npm run server », « npm run dev » et « npm test ».
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const files = ['src/config/site.js', 'src/config/head.js', 'src/config/overrides.js', 'src/data/content.js', 'src/lib/codes.js', 'src/lib/captcha.js']
for (const f of files) {
  const dest = path.join(root, 'server/shared', f.replace(/^src\//, ''))
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(path.join(root, f), dest)
}
console.log(`[sync-shared] ${files.length} fichiers copiés dans server/shared/`)
