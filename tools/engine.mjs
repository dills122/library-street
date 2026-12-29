// Keep index.html usable directly from an offline checkout. The npm package
// is the source of both the browser script and its license.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const root=new URL('../',import.meta.url)
for(const [source,asset] of [
  ['dist/ordinary-hours.global.js','ordinary-hours.global.js'],
  ['LICENSE','Ordinary-Hours-LICENSE']
]){
  const published=readFileSync(new URL('node_modules/ordinary-hours/'+source,root))
  const file=new URL('assets/'+asset,root)
  if(process.argv.includes('--sync')) writeFileSync(file,published)
  else if(!existsSync(file)||!published.equals(readFileSync(file))){
    throw new Error(asset+' differs from the installed package. Run npm run sync:engine.')
  }
}
