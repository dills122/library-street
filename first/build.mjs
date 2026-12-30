import {readFileSync as read,writeFileSync as write} from 'node:fs'
const source=name=>read(name,'utf8')
const uri=(f,mime)=>'data:'+mime+';base64,'+read(f).toString('base64')
let html=source('index.html')
  .replace('<link rel="stylesheet" href="../live/kit/page/overlay/controls.css">',()=>'<style>'+source('../live/kit/page/overlay/controls.css')+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,f)=>'<script>\n'+source(f).replace(/<\/script/gi,'<\\/script')+'\n</script>')
html=html.replaceAll('assets/serif.woff2',()=>uri('assets/serif.woff2','font/woff2'))
for(const name of ['empty','fleet','library','spring','summer','winter','maples','thaw']){
 const f='assets/'+name+'.webp'
 html=html.replaceAll(f,()=>uri(f,'image/webp'))
}
html=html.replace('</html>',()=>'<!--\n'+source('assets/Ordinary-Hours-LICENSE')+'\n'+source('assets/Cormorant-LICENSE')+'\n-->\n</html>')
write('Library-Street.html',html)
console.log('Packed',html.length,'characters')
