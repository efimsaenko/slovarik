import {day} from './study.js'
const tomorrow=key=>new Date(Date.parse(key+'T00:00:00+03:00')+86400000)
export function likely(p,c){
 if(p.mem[c.id]||!p.result||p.result.miss.includes(c.id))return false
 return p.result.known.includes(c.id)||(!p.result.falseHits&&c.rank<=p.result.start)
}
export function dailyPlan(p,ordered,now){
 const today=day(now),end=tomorrow(today),events=p.events.filter(e=>day(new Date(e.at))===today)
 const counts=new Map(),last=new Map(),introduced=new Set(),passed=new Set(),added=new Set()
 let checked=0,retained=0,checkedYesterday=0,retainedYesterday=0
 const yesterday=day(new Date(+end-2*86400000))
 events.forEach((e,i)=>{
  counts.set(e.id,(counts.get(e.id)||0)+1);last.set(e.id,i)
  if(e.first||e.kind==='know'||e.kind==='pass')introduced.add(e.id)
  if(e.first)added.add(e.id)
  if(e.kind==='pass')passed.add(e.id)
  if(e.kind==='check'&&counts.get(e.id)===1&&p.mem[e.id]?.since===yesterday){
   checkedYesterday++;if(e.grade!=='again')retainedYesterday++
  }
 })
 for(const id of added){
  const checks=events.filter(e=>e.id===id&&e.kind==='check')
  if(checks.length){checked++;if(checks.at(-1).grade!=='again')retained++}
 }
 const goal=Math.min(p.goal,10),limit=Math.max(p.goal,goal*2)
 const due=[],later=[],hold=[]
 for(const [key,m] of Object.entries(p.mem)){
  const id=+key,n=counts.get(id)||0
  if(n>=3||passed.has(id)){if(m.lastGrade==='again'||passed.has(id))hold.push(id);continue}
  if(n&&events[last.get(id)].kind==='know')continue
  if(n&&m.lastGrade==='again'||+new Date(m.due)<+end){
   if(n&&events.length-last.get(id)<=3)later.push(id)
   else due.push(id)
  }
 }
 due.sort((a,b)=>+new Date(p.mem[a].due)-new Date(p.mem[b].due))
 const pool=[],upper=[],control=[],gaps=new Set(p.result?.miss||[])
 const start=p.result?.start||0
 for(const c of ordered){
  if(p.mem[c.id]||counts.has(c.id))continue
  if(gaps.has(c.id))continue
  if(likely(p,c))control.push(c.id)
  else if(c.rank>start+1000)upper.push(c.id)
  else pool.push(c.id)
 }
 const missed=[...gaps].filter(id=>!p.mem[id]&&!counts.has(id))
 const fresh=[]
 let a=0,b=0,c=0,d=0
 for(let i=introduced.size;i<limit&&added.size<goal;i++){
  const index=i%20
  const id=(index===9?control[(Math.floor(+end/86400000)+c++)%control.length]:index%5===3?upper[b++]:null)??missed[d++]??pool[a++]??upper[b++]??control.find(x=>!fresh.includes(x))
  if(!id)break
  fresh.push(id)
 }
 if(!due.length&&!fresh.length){
  for(let i=later.length-1;i>=0;i--){
   const id=later[i]
   if(events[last.get(id)].kind==='check'&&p.mem[id].lastGrade==='again'&&events.length-last.get(id)===1){
    hold.push(id);later.splice(i,1)
   }
  }
 }
 const next=due[0]||fresh[0]||later[0]||null
 return {next,goal,limit,seen:introduced.size,added:added.size,checked,retained,checkedYesterday,retainedYesterday,
  waiting:[...due,...later],hold:[...new Set([...hold,...passed])],fresh,ids:[...counts.keys()],done:!next}
}
export function reviewDay(key){return tomorrow(key)}
