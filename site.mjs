// Puts together in dist/ what is published: the painting, and the first version of it in dist/first/.     node site.mjs     (after: npm run build)
import { cpSync, rmSync, readdirSync, statSync } from 'node:fs'; import { fileURLToPath } from 'node:url'
const at = (p) => fileURLToPath(new URL(p, import.meta.url)), OURS = /^(tests|package\.json|README\.md|film.*\.json|.*\.mjs)$/          // tools and notes stay here
rmSync(at('dist'), { recursive: true, force: true })
for (const f of readdirSync(at('live'))) if (!OURS.test(f)) cpSync(at('live/' + f), at('dist/' + f), { recursive: true, filter: (p) => !(/\.bin$/.test(p) && /data/.test(p)) && !p.endsWith('.DS_Store') })
cpSync(at('first/Library-Street.html'), at('dist/first/index.html'))
let n = 0, b = 0; for (const f of readdirSync(at('dist'), { recursive: true })) { const s = statSync(at('dist/' + f)); if (s.isFile()) { n++; b += s.size } } console.log(`dist: ${n} files, ${(b / 1e6).toFixed(0)} MB`)
