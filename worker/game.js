import {stage} from './progress.js'

export function mastery(mem){
 const known=Object.values(mem).filter(m=>stage(m)==='known').length
 const target=Math.min(10000,(Math.floor(known/50)+1)*50)
 return {known,target,level:Math.floor(known/50)+1,percent:known===10000?100:known%50*2}
}
export function experience(days){
 return Object.values(days).reduce((total,d)=>total+2*(d.learned||0)+(d.repeats||0)+(d.practice||0),0)
}
export function summary(entries){
 const games=entries.filter(x=>x.game)
 const regular=entries.filter(x=>!x.game)
 const percent=a=>a.length?Math.round(a.filter(x=>x.ok).length*100/a.length):null
 const fresh=regular.filter(x=>x.fresh).length
 return {fresh,count:regular.length,xp:entries.length+fresh,seconds:entries.reduce((a,x)=>a+x.seconds,0),
  accuracy:percent(regular),quiz:percent(games),games:games.length,correct:games.filter(x=>x.ok).length}
}
export function round(entries,random=Math.random){
 const pool=[]
 for(const x of entries.filter(x=>!x.game).slice(-10).reverse()){
  if(pool.some(p=>p.word===x.word||p.translation===x.translation))continue
  pool.push(x)
 }
 if(pool.length<3)return []
 function mix(items){
  const list=items.slice()
  for(let i=list.length-1;i>0;i--){
   const j=Math.floor(random()*(i+1))
   ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
 }
 return mix(pool).slice(0,3).map((answer,i)=>({
  answer,reverse:i===1,options:mix([answer,...mix(pool.filter(x=>x!==answer)).slice(0,2)])
 }))
}
