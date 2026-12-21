export function week(days,today){
 const now=new Date(today+'T00:00:00Z')
 const date=i=>new Date(+now+i*86400000).toISOString().slice(0,10)
 const monday=-((now.getUTCDay()+6)%7)
 const done=!!days[today]?.complete
 let count=0
 while(days[date((done?0:-1)-count)]?.complete)count++
 return {count,done,dates:Array.from({length:7},(_,i)=>date(monday+i))}
}
