import anchors from './anchors.txt'
const groups=anchors.trim().split(/\r?\n\s*\r?\n/).map(g=>g.split(/\r?\n/).map(row=>row.split('|')[0]))
const labels=['A1','A2','B1','B2','C1','C2']
export function testPlan(deck,seed,answers=[],method=1){
 let v=seed
 const random=n=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return Math.floor(v/4294967296*n)}
 function pick(arr,n){
  const pool=arr.slice()
  return Array.from({length:n},()=>pool.splice(random(pool.length),1)[0])
 }
 const index=new Map(deck.map(c=>[c.word,c]))
 const excluded=new Set(groups.flat());const steps=[]
 for(const [band,list] of groups.entries()){
  const pool=list.map(w=>index.get(w))
  for(const c of pick(pool,5)){
   const others=pick(pool.filter(x=>x.id!==c.id),3)
   steps.push({id:c.id,band,options:pick([...others,c],4).map(x=>x.id)})
  }
 }
 for(let i=0;i<10;i++){
  const pool=deck.filter(c=>Math.floor((c.rank-1)/1000)===i&&!excluded.has(c.word))
  const sample=pick(pool,3)
  for(const c of sample)steps.splice(random(steps.length+1),0,{id:c.id,layer:i})
 }
 for(const fake of ['velnish','trospen','plimvake'])steps.splice(random(steps.length+1),0,{fake})
 // Keep the 5-item sample per level, adapting the next translation prompt to the last answer.
 const pools=groups.map((_,b)=>steps.filter(q=>q.band===b))
 let target=2
 const plan=steps.map((step,i)=>{
  if(!step.options)return step
  const band=pools.map((p,b)=>p.length?b:-1).filter(b=>b>=0)
   .sort((a,b)=>Math.abs(a-target)-Math.abs(b-target))[0]
  const chosen=pools[band].shift()
  target=band+(answers[i]===chosen.id?1:-1)
  return chosen
 })
 if(method!==2)return plan
 // Generate the additional distractors after sampling so past answers never move a question.
 return plan.map(q=>{
  if(q.options)return q
  const valid=q.id?[deck[q.id-1]]:[]
  const terms=new Set(valid.flatMap(c=>c.translation.toLowerCase().split(/[,;] */)))
  for(let tries=0;valid.length<4&&tries<500;tries++){
   const c=deck[random(deck.length)]
   const meanings=c.translation.toLowerCase().split(/[,;] */)
   if(meanings.some(t=>terms.has(t)))continue
   meanings.forEach(t=>terms.add(t));valid.push(c)
  }
  return {...q,options:pick(valid,valid.length).map(c=>c.id)}
 })
}
export function score(deck,steps,answers){
 const marks=Array(6).fill(0),layers=Array(10).fill(0),miss=[],known=[]
 let falseHits=0
 for(const [i,q] of steps.entries()){
  const a=answers[i]
  if(q.fake){if(q.options?a!==0:a===1)falseHits++;continue}
  const ok=q.options?a===q.id:a===1
  if(q.band!=null)marks[q.band]+=Number(ok)
  else layers[q.layer]+=Number(ok)
  ;(ok?known:miss).push(q.id)
 }
 let mastered=-1
 while(mastered<5&&marks[mastered+1]>=4)mastered++
 const level=mastered<0?'До A1':labels[mastered]
 const objective=steps.some(q=>q.fake&&q.options)
 const correct=layers.reduce((a,b)=>a+b,0)
 const wrong=steps.filter((q,i)=>q.layer!=null&&answers[i]!==0&&answers[i]!==q.id).length
 const estimate=objective?Math.max(0,correct-wrong/3):correct*(1-falseHits/3)
 const size=Math.round(estimate/30*100)*100
 const start=Math.max(0,layers.findIndex(x=>x<3))
 return {level,size,marks,layers,miss,known,falseHits,start:layers.every(x=>x===3)?9000:start*1000}
}


