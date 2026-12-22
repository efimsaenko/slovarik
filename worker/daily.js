import {day} from './study.js'
const tomorrow=key=>new Date(Date.parse(key+'T00:00:00+03:00')+86400000)

export function dailyPlan(p,ordered,now){
 const today=day(now),end=tomorrow(today)
 const events=p.events.filter(e=>day(new Date(e.at))===today)
 const counts=new Map(),last=new Map(),seen=new Set(),added=new Set(),earned=new Set(),hold=new Set()
 let checkedYesterday=0,retainedYesterday=0
 events.forEach((e,i)=>{
  counts.set(e.id,(counts.get(e.id)||0)+1);last.set(e.id,i)
  if(e.first||e.kind==='know'||e.kind==='pass')seen.add(e.id)
  if(e.first)added.add(e.id)
  if(e.kind==='pass')hold.add(e.id)
  if(e.credit)earned.add(e.id)
  if(e.confirmation){checkedYesterday++;if(e.grade!=='again')retainedYesterday++}
 })
 const goal=Math.min(p.goal,10),due=[],later=[]
 for(const [key,m] of Object.entries(p.mem)){
  const id=+key,n=counts.get(id)||0
  if(n>=3||hold.has(id)){
   if(m.lastGrade==='again')hold.add(id)
   continue
  }
  if(m.paused===today){hold.add(id);continue}
  if(n&&events[last.get(id)].kind==='know'||earned.has(id))continue
  if(n&&m.lastGrade==='again'||+new Date(m.due)<+end){
   if(n&&events.length-last.get(id)<=3)later.push(id)
   else due.push(id)
  }
 }
 due.sort((a,b)=>+new Date(p.mem[a].due)-new Date(p.mem[b].due))
 const fresh=[]
 if(earned.size<goal){
  const pool=[],upper=[],control=[],gaps=new Set(p.result?.miss||[])
  const start=p.result?.start||0
  for(const c of ordered){
   if(p.mem[c.id]||counts.has(c.id)||gaps.has(c.id))continue
   if(c.rank<=start)control.push(c.id)
   else if(c.rank>start+1000)upper.push(c.id)
   else pool.push(c.id)
  }
  const missed=[...gaps].filter(id=>!p.mem[id]&&!counts.has(id))
  let a=0,b=0,c=0,d=0
  // Preview only the next batch. There is no cap on how many words can be seen.
  for(let i=seen.size;i<seen.size+20;i++){
   const index=i%20
   const id=(index===9?control[c++]:index%5===3?upper[b++]:null)??missed[d++]??pool[a++]??upper[b++]??control[c++]
   if(!id)break
   fresh.push(id)
  }
 }
 const waiting=[...due,...later]
 const active=waiting.filter(id=>!p.mem[id].claim&&!p.mem[id].confirmed).length
 const needFresh=earned.size+active<goal
 const reached=earned.size>=goal
 const next=due[0]||(needFresh&&fresh[0])||later[0]||fresh[0]||null
 return {next,goal,earned:earned.size,seen:seen.size,added:added.size,checkedYesterday,retainedYesterday,
  waiting,hold:[...hold],fresh,ids:[...counts.keys()],done:!next,reached}
}
export function reviewDay(key){return tomorrow(key)}
