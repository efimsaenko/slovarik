import {dailyPlan,reviewDay} from './daily.js'
import {review,day} from './study.js'
const grades=['again','good','easy']
export function stage(memory){
 if(!memory)return 'new'
 if(memory.lastGrade==='again'||memory.state===3||memory.state===1&&memory.learning_steps===0)return 'hard'
 if(memory.state===2&&memory.scheduled_days>=21)return 'known'
 return 'learning'
}
export function status(p,ordered,now){
 const today=day(now),end=Date.parse(today+'T00:00:00+03:00')+86400000
 const seen=p.mem
 const result=p.result
 const gap=result?.miss.find(id=>!seen[id])
 const known=new Set(result?.known)
 const fresh=gap||ordered.find(c=>c.rank>(result?.start||0)&&!seen[c.id]&&!known.has(c.id))?.id||ordered.find(c=>!seen[c.id])?.id
 let first=Infinity,firstId=null,dueNow=0,remaining=0
 for(const [key,m] of Object.entries(seen)){
  const due=+new Date(m.due)
  if(due>=end)continue
  remaining++
  if(due<=now)dueNow++
  if(due<first){first=due;firstId=Number(key)}
 }
 // The daily target is a milestone. A due card always takes precedence.
 const next=dueNow?firstId:fresh??null
 const answers=p.events.filter(e=>+new Date(e.at)>=end-86400000&&+new Date(e.at)<end)
 const learned=answers.filter(e=>e.first).length
 const repeats=answers.filter(e=>!e.first&&(!e.kind||e.kind==='check')).length
 const plan=dailyPlan(p,ordered,now)
 const last=p.days[today]
 const completedEarlier=last?.complete&&last.goal===p.goal
 const complete=!!(completedEarlier||(answers.length&&(answers.some(e=>e.kind)?plan.done:learned>=p.goal&&!remaining)))
 const intervals=next?grades.map(g=>review(seen[next],g,now).due):[]
 return {plan,learned,repeats,remaining,dueNow,next,intervals,complete,today,waitUntil:firstId?seen[firstId].due:null}
}
export function updateToday(p,ordered,now){
 const state=status(p,ordered,now)
 const answers=p.events.filter(e=>day(new Date(e.at))===state.today)
 const old=p.days[state.today]||{}
 p.days[state.today]={...old,retained:state.plan.retained,checked:state.plan.checked,retainedYesterday:state.plan.retainedYesterday,checkedYesterday:state.plan.checkedYesterday,goal:p.goal,learned:state.learned,repeats:state.repeats,complete:state.complete,seconds:answers.reduce((v,e)=>v+e.seconds,old.practiceSeconds||0),correct:answers.filter(e=>!e.first&&(!e.kind||e.kind==='check')&&e.grade!=='again').length}
 return state
}
export function gradeCard(p,input,now){
 const id=input.id,old=p.mem[id]||null,today=day(now)
 p.events=p.events.filter(e=>day(new Date(e.at))===today)
 p.undo={id,old,wasComplete:p.days[today]?.complete||false}
 const kind=input.kind
 const memory={...review(old,input.grade,now),lastGrade:input.grade,since:old?.since||today,familiar:false}
 if(kind==='know'){memory.familiar=true;memory.due=new Date(+reviewDay(today)+29*86400000)}
 if(kind==='pass')memory.due=reviewDay(today)
 if(kind==='check'&&(memory.since===today||input.grade==='again'&&p.events.filter(e=>e.id===id).length>=2))memory.due=reviewDay(today)
 if(kind!=='pass'||old)p.mem[id]=memory
 p.events.push({id,at:now,kind,first:!old&&kind!=='know'&&kind!=='pass',grade:input.grade,seconds:Math.max(0,Math.min(60,Math.round((+input.seconds||0)*1000)/1000))})
}
export function undoAnswer(p,now){
 const key=day(now)
 if(!p.undo||!p.events.length||day(new Date(p.events.at(-1).at))!==key)return false
 if(p.undo.old)p.mem[p.undo.id]=p.undo.old
 else delete p.mem[p.undo.id]
 if(p.days[key])p.days[key].complete=!!p.undo.wasComplete
 p.undo=null;p.events.pop()
 return true
}
export function extra(p,input,now){
 const daily=p.days[day(now)]??={}
 daily.practice=(daily.practice||0)+1
 daily.practiceCorrect=(daily.practiceCorrect||0)+Number(input.grade!=='again')
 daily.practiceSeconds=(daily.practiceSeconds||0)+Math.max(0,Math.min(60,Math.round((+input.seconds||0)*1000)/1000))
}
const fields=['due','stability','difficulty','scheduled_days','reps','lapses','learning_steps','state','last_review','lastGrade','since','familiar']
export function serialize(p){
 const mem={}
 for(const [id,m] of Object.entries(p.mem))mem[id]=fields.map(f=>m[f])
 return JSON.stringify({...p,mem})
}
export function restore(body){
 const p=JSON.parse(body)
 for(const [key,m] of Object.entries(p.mem))if(Array.isArray(m))p.mem[key]=Object.fromEntries(fields.map((f,i)=>[f,m[i]]))
 return p
}
