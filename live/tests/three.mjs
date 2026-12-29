// lets node find three.js where the page does. Import this before anything that draws
import { registerHooks } from 'node:module'
const at = new URL('../vendor/three.module.js', import.meta.url).href
registerHooks({ resolve: (name, context, next) => name === 'three' ? { url: at, shortCircuit: true } : next(name, context) })
