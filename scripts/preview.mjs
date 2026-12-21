import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_profiles.sql','utf8'))
const env={DB:{prepare(q){return {bind(...args){const s=db.prepare(q);return {first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})}}}},batch:a=>a.map(s=>s.run())}}
createServer(async(req,res)=>{
 const h=new Headers(req.headers)
 h.delete('oai-authenticated-user-id')
 if(!h.get('cookie')?.includes('guest=true'))h.set('oai-authenticated-user-id','demo')
 let buf='';for await(const part of req)buf+=part
 const r=await worker.fetch(new Request('http://localhost:8766'+req.url,{headers:h,method:req.method,body:buf||undefined}),env)
 res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()))
}).listen(8766,'127.0.0.1',()=>console.log('http://localhost:8766'))
