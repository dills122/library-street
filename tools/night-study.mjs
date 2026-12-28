// Run from the repository root. The normal viewer and the Pages job only
// use build.mjs. The study is a separate, self-contained local document.
import '../build.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
const gallery=readFileSync('Library-Street.html','utf8')
const panel=readFileSync(new URL('./study.html',import.meta.url),'utf8')
const output=gallery.replace('<title>Library Street · Detroit</title>','<title>Library Street · Night study</title>')
  .replace('</body>',()=>panel+'\n</body>')
if(!output.includes('id="studyDesk"'))throw Error('Missing study panel')
writeFileSync('Night-Study.html',output)
console.log('Open Night-Study.html in a browser')
