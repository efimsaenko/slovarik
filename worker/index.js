import pack0 from './materials/00.json'
import pack1 from './materials/01.json'
import pack2 from './materials/02.json'
import pack3 from './materials/03.json'
import pack4 from './materials/04.json'
import pack5 from './materials/05.json'
import pack6 from './materials/06.json'
import pack7 from './materials/07.json'
import pack8 from './materials/08.json'
import pack9 from './materials/09.json'
import pack10 from './materials/10.json'
import pack11 from './materials/11.json'
import pack12 from './materials/12.json'
import pack13 from './materials/13.json'
import pack14 from './materials/14.json'
import pack15 from './materials/15.json'
import pack16 from './materials/16.json'
import pack17 from './materials/17.json'
import pack18 from './materials/18.json'
import pack19 from './materials/19.json'
const packs=[pack0,pack1,pack2,pack3,pack4,pack5,pack6,pack7,pack8,pack9,pack10,pack11,pack12,pack13,pack14,pack15,pack16,pack17,pack18,pack19]
import {palettes} from './palettes.js'
import {generateRegistrationOptions,generateAuthenticationOptions,verifyRegistrationResponse,verifyAuthenticationResponse} from '@simplewebauthn/server'
import {applyStudy,status,updateToday,gradeCard,extra,undoAnswer,restore,serialize} from './progress.js'
import {day} from './study.js'
import contents from './deck.txt'
import credits from './credits.txt'
import {testPlan,score} from './quiz.js'
import base from './base.html'
import client from './client.txt'
import logo from './icon.png'
import sw from './sw.txt'
const deck=JSON.parse(contents)
const ordered=[...deck].sort((a,b)=>a.rank-b.rank)
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store',...headers}})
const fail=(status=400)=>json({error:status},status)
const cookie=(token,age)=>({'Set-Cookie':'__Host-vocab='+token+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age})
async function api(req,url,db){
 const path=url.pathname.slice(5)
 const uid=req.headers.get('oai-authenticated-user-id')
 if(!uid)return fail(401)
 if(req.method!=='GET'&&(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json'))return fail(403)
 if(req.method==='GET'&&path!=='state')return fail(405)
 if(req.method==='POST'&&path==='state')return fail()
 const input=req.method==='POST'?await req.json():{}
 const now=new Date(),ms=+now
 const sql=(q,...values)=>db.prepare(q).bind(...values)

 const token=req.headers.get('Cookie')?.match(/(?:^|; *)__Host-vocab=([^;]+)/)?.[1]||'-'
 const auth=path==='challenge'||path==='verify'
 // One read for routine actions. Never load a locked profile into a response.
 const row=await sql(`SELECT p.body,p.version,
  (SELECT count(*) FROM passkeys WHERE uid=?) AS keyCount,
  EXISTS(SELECT 1 FROM unlocks WHERE uid=? AND token=? AND expires>?) AS open
  FROM (SELECT ? AS owner) u LEFT JOIN profiles p ON p.uid=u.owner`,uid,uid,token,ms,uid).first()
 const unlocked=!row.keyCount||row.open
 const keys=auth?(await sql('SELECT id,data FROM passkeys WHERE uid=?',uid).all()).results:[]
 const rpID=url.hostname
 const name=decodeURIComponent(req.headers.get('oai-authenticated-user-full-name')||'').split(' ')[0].slice(0,30)
 if(path==='challenge'){
  const register=input.register===true
  if(register&&(!unlocked||keys.length>=5))return fail(403)
  const list=keys.map(({id})=>({id}))
  const options=register?await generateRegistrationOptions({rpName:'Словарик',rpID,userName:name||'Словарик',excludeCredentials:list,authenticatorSelection:{userVerification:'required',residentKey:'preferred'}}):
    await generateAuthenticationOptions({rpID,userVerification:'required',allowCredentials:list})
  await sql('INSERT OR REPLACE INTO challenges VALUES (?,?,?)',uid,(register?'r':'a')+options.challenge,ms+120000).run()
  return json(options)
 }
 if(path==='verify'){
  const challenge=await sql('DELETE FROM challenges WHERE uid=? AND expires>? RETURNING value',uid,ms).first()
  if(!challenge)return fail(409)
  const params={response:input.response,expectedOrigin:url.origin,expectedRPID:rpID,expectedChallenge:challenge.value.slice(1),requireUserVerification:true}
  if(challenge.value[0]==='r'){
   if(!unlocked)return fail(403)
   const result=await verifyRegistrationResponse(params)
   if(!result.verified)return fail(403)
   const c=result.registrationInfo.credential
   await sql('INSERT INTO passkeys VALUES(?,?,?)',c.id,uid,JSON.stringify({...c,publicKey:Array.from(c.publicKey)})).run()
  }else{
   const key=keys.find(k=>k.id===input.response.id)
   if(!key)return fail(403)
   const data=JSON.parse(key.data)
   const result=await verifyAuthenticationResponse({...params,credential:{...data,publicKey:new Uint8Array(data.publicKey)}})
   if(!result.verified)return fail(403)
   await sql('UPDATE passkeys SET data=? WHERE uid=? AND id=?',JSON.stringify({...data,counter:result.authenticationInfo.newCounter}),uid,key.id).run()
  }
  const fresh=crypto.randomUUID()
  await db.batch([sql('DELETE FROM unlocks WHERE uid=? AND expires<=?',uid,ms),sql('INSERT INTO unlocks VALUES(?,?,?)',fresh,uid,ms+900000)])
  return json({ok:true},200,cookie(fresh,900))
 }
 if(path==='lock'){
  await sql('DELETE FROM unlocks WHERE uid=? AND token=?',uid,token).run()
  return json({ok:true},200,cookie('',0))
 }
 if(!unlocked)return fail(423)
 const p=row.body?restore(row.body):{name,goal:10,mem:{},events:[],days:{},minutes:0}
 const version=row?.version??0
 const today=day(now)
 let latest
 if(path!=='state'){
  if(input.version!==version)return fail(409)
  if(path==='assessment'){
   if(!Number.isInteger(input.seed)||!Array.isArray(input.answers)||input.answers.length>63)return fail()
   const method=input.method===2?2:1
   const steps=testPlan(deck,input.seed,input.answers,method)
   if(input.answers.some((a,i)=>!(steps[i].options?[0,...steps[i].options]:[0,1,2]).includes(a)))return fail()
   p.quiz={method,seed:input.seed,answers:input.answers}
   if(input.answers.length===steps.length){
    p.result={...score(deck,steps,input.answers),at:now,method}
    p.history=[...(p.history||[]),{...p.quiz,...p.result}].slice(-20)
   }
  }else if(path==='flag'&&Number.isInteger(input.id)&&deck[input.id-1]&&['star','hard'].includes(input.flag)&&typeof input.on==='boolean'){
   p.flags??={}
   const flags=p.flags[input.id]??={}
   if(input.on)flags[input.flag]=true
   else delete flags[input.flag]
   if(!Object.keys(flags).length)delete p.flags[input.id]
  }else if(path==='study'&&deck[input.id-1]){
   if(!applyStudy(p,input,ordered,now))return fail(409)
  }else if(path==='daily'&&Number.isInteger(input.id)&&deck[input.id-1]){
   const plan=status(p,ordered,now).plan
   if(input.id!==plan.next)return fail(409)
   const ready=p.mem[input.id]
   if(ready?input.kind!=='pass'&&(input.kind!=='check'||!['good','again'].includes(input.grade)):!['add','know','pass'].includes(input.kind))return fail()
   if(!ready||input.kind==='pass')input.grade=input.kind==='know'?'easy':'again'
   gradeCard(p,input,now)
  }else if(path==='grade'&&Number.isInteger(input.id)&&deck[input.id-1]&&['again','good','easy'].includes(input.grade)){
   const memory=p.mem[input.id]
   if(memory && new Date(memory.due)>now)return fail(409)
   // A card can become due while the learner is already answering another.
   if(!memory && input.id!==status(p,ordered,now).next && !status(p,ordered,now).dueNow)return fail(409)
   gradeCard(p,{...input,kind:undefined},now)
  }else if(path==='practice'&&['again','good','easy'].includes(input.grade)){
   extra(p,input,now)
  }else if(path==='undo'){
   if(!undoAnswer(p,now))return fail(409)
  }else if(path==='settings'&&Number.isInteger(input.goal)&&input.goal>=0&&input.goal<=100&&typeof input.name==='string'){
   if(Object.hasOwn(palettes,input.accent))p.accent=input.accent
   p.goal=input.goal;p.name=input.name.trim().slice(0,30)
  }else return fail()
  if(path!=='assessment')latest=updateToday(p,ordered,now)
  const body=serialize(p)
  const saved=row.body?await sql('UPDATE profiles SET body=?,version=version+1 WHERE uid=? AND version=?',body,uid,version).run():
    await sql('INSERT OR IGNORE INTO profiles VALUES(?,1,?)',uid,body).run()
  if(!saved.meta.changes)return fail(409)
  if(input.compact&&path!=='undo')return json({version:version+1,today,next:latest?.next,memory:path==='grade'||path==='daily'?p.mem[input.id]:undefined})
 }
 return json({...(latest??status(p,ordered,now)),courses:p.courses,lastCourse:p.lastCourse,flags:p.flags,history:(p.history||[]).map(({level,size,at})=>({level,size,at})),events:p.events,quiz:p.quiz,result:p.result,accent:p.accent,name:p.name,goal:p.goal,days:p.days,today,version:version+(path==='state'?0:1),mem:p.mem,keys:row.keyCount,undo:!!p.undo&&day(new Date(p.events.at(-1).at))===today})
}
export default {async fetch(req,env){
 const url=new URL(req.url)
 try{
 const part=/^\/api\/materials\/(\d{1,2})$/.exec(url.pathname)
 if(part&&packs[+part[1]])return new Response(packs[+part[1]],{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public,max-age=86400'}})
 if(url.pathname==='/api/cards'&&req.method==='GET')return new Response(contents,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'public,max-age=300'}})
 if(url.pathname==='/credits')return new Response(credits,{headers:{'Content-Type':'text/plain; charset=utf-8'}})
 if(url.pathname.startsWith('/api/'))return await api(req,url,env.DB)
 const file=(data,type)=>new Response(data,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache','Referrer-Policy':'no-referrer'}})
 if(url.pathname==='/manifest.webmanifest')return json({name:'Словарик',short_name:'Словарик',start_url:'/',display:'standalone',theme_color:'#008a12',background_color:'#ffffff',icons:[{src:'/icon.png',sizes:'512x512',type:'image/png'}]})
 if(url.pathname==='/icon.png'||url.pathname==='/favicon.ico')return file(logo,'image/png')
 if(url.pathname==='/sw.js')return file(sw,'application/javascript; charset=utf-8')
 if(url.pathname==='/app.js')return file(client,'application/javascript; charset=utf-8')
 if(url.pathname==='/')return file(base+'<script src="/app.js"></script></html>','text/html; charset=utf-8')
 return fail(404)
 }catch{return fail(500)}
}}




