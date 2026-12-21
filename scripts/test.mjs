import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from '../dist/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync('drizzle/0000_profiles.sql','utf8'))
const env={DB:{prepare(q){return {bind(...args){const s=db.prepare(q);return {first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})}}}},batch:a=>a.map(s=>s.run())}}
async function api(uid,path,data,status=200){
 const req=new Request('https://example.com/api/'+path,{method:data?'POST':'GET',headers:{origin:'https://example.com','content-type':'application/json','oai-authenticated-user-id':uid},body:data?JSON.stringify(data):undefined})
 const r=await worker.fetch(req,env);assert.equal(r.status,status,path);return r.json()
}
await api('','state',null,401)
assert.equal((await api('','cards')).length,10000)
const a=await api('a','state')
const answer={id:a.next,version:a.version,grade:'easy'}
assert.equal((await api('a','grade',answer)).learned,1)
await api('a','grade',answer,409)
assert.equal((await api('b','state')).learned,0)
assert.equal((await api('a','undo',{version:1})).learned,0)
assert.ok((await api('a','challenge',{register:true})).challenge)
db.exec("INSERT INTO passkeys VALUES ('one','a','{}')")
await api('a','state',null,423)
await api('a','settings',{goal:0,version:2,name:'a'},423)
assert.equal((await api('b','state')).keys,0)
console.log('PASS')

import {week} from '../worker/week.js'
const days={'2026-12-19':{complete:true},'2026-12-20':{complete:true}}
assert.equal(week(days,'2026-12-21').count,2)
assert.equal(week(days,'2026-12-21').dates[6],'2026-12-27')
assert.equal(week(days,'2026-12-22').count,0)
days['2026-12-21']={complete:true}
assert.equal(week(days,'2026-12-21').count,3)
assert.equal(week({},'2027-01-01').dates[0],'2026-12-28')

const words=await api('','cards')
assert.equal(new Set(words.map(c=>c.word)).size,10000)
assert.equal(words[2].word,'home')
assert.equal(words[2].translation,'дом, домой, дома')
assert.equal(words.filter(c=>!c.translation||!c.rank).length,0)
const q={seed:42,answers:[0,0],version:0}
await api('c','assessment',q)
assert.equal((await api('c','state')).quiz.answers.length,2)
const result=await api('c','assessment',{...q,answers:Array(63).fill(0),version:1})
assert.equal(result.result.size,0)
assert.equal(result.next,result.result.miss[0])
assert.equal(result.learned,0)
assert.equal((await api('b','state')).result,undefined)
await api('c','assessment',{...q,answers:Array(64).fill(0),version:2},400)
import {palettes} from '../worker/palettes.js'
function luminance(color){
 const rgb=color.slice(1).match(/../g).map(hex=>parseInt(hex,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
}
for(const [title,light,ink,dark,bright,surface,shade] of Object.values(palettes)){
 for(const [a,b] of [[light,'#ffffff'],[ink,surface],[dark,'#081a0c'],[bright,shade]]){
  const [lo,hi]=[luminance(a),luminance(b)].sort((x,y)=>x-y)
  assert.ok((hi+.05)/(lo+.05)>=4.5,title)
 }
}
await api('b','settings',{goal:12,name:'Test',accent:'rose',version:0})
assert.equal((await api('b','state')).accent,'rose')
assert.equal((await api('c','state')).accent,undefined)
let flow=await api('endless','state')
for(let i=1;i<=24;i++){
 const id=flow.next
 assert.ok(id)
 flow=await api('endless','grade',{id,version:flow.version,grade:'easy',seconds:2})
 assert.equal(flow.learned,i)
 assert.equal(flow.complete,i>=10)
}
const extra=await api('endless','practice',{version:flow.version,grade:'good',seconds:4})
assert.deepEqual(extra.mem,flow.mem)
assert.equal(extra.days[extra.today].seconds,52)
assert.equal(extra.days[extra.today].practice,1)
const back=await api('endless','undo',{version:extra.version})
assert.equal(back.learned,23)
assert.equal(back.complete,true)
const small=await api('endless','grade',{id:back.next,version:back.version,grade:'again',compact:true})
assert.equal(small.memory.lastGrade,'again')
assert.ok(small.next)
assert.equal((await api('endless','state')).learned,24)
console.log('PASS endless, practice, undo, compact save')
const standalone = (await import('../guest.js')).default
const guestRequest = new Request('https://example.com/api/state', {
  headers: {'oai-authenticated-user-id':'demo'}
})
assert.equal((await standalone.fetch(guestRequest,{})).status,401)
console.log('PASS guest isolation')
import {mastery,experience,round,summary} from '../worker/game.js'
const mastered=Object.fromEntries(Array.from({length:50},(_,i)=>[i,{state:2,scheduled_days:21}]))
assert.deepEqual(mastery(mastered),{known:50,target:100,level:2,percent:0})
assert.equal(mastery({1:{state:2,scheduled_days:20}}).known,0)
const batch=Array.from({length:10},(_,i)=>({word:'w'+i,translation:'t'+i,fresh:true,seconds:2,ok:i!==1}))
assert.equal(round(batch).length,3)
assert.equal(round([batch[0],batch[0],batch[2]]).length,0)
for(const q of round(batch))assert.equal(q.options.filter(x=>x===q.answer).length,1)
const total=summary([...batch,{game:true,ok:true,seconds:3}])
assert.equal(total.accuracy,90)
assert.equal(total.quiz,100)
assert.equal(total.seconds,23)
assert.equal(total.xp,experience([{learned:10,practice:1}]))
console.log('PASS quiz, summary and mastery')
