import {build} from 'esbuild'
import {cp,mkdir,writeFile} from 'node:fs/promises'
await mkdir('dist/server',{recursive:true})
await mkdir('dist/.openai',{recursive:true})
await writeFile('dist/.openai/hosting.json',JSON.stringify({d1:'DB',r2:null}))
await cp('drizzle','dist/drizzle',{recursive:true})
await import('./deck.mjs')
const client=await build({entryPoints:['worker/ui.js'],bundle:true,charset:'utf8',loader:{'.txt':'text'},format:'iife',write:false})
await build({entryPoints:['worker/index.js'],bundle:true,charset:'utf8',format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js',loader:{'.json':'text','.txt':'text','.png':'binary','.html':'text'},plugins:[{name:'client',setup(b){b.onResolve({filter:/client\.txt$/},()=>({path:'app',namespace:'app'}));b.onLoad({filter:/.*/,namespace:'app'},()=>({contents:client.outputFiles[0].text,loader:'text'}))}}]})



