// Keep pinch zoom and native text selection. Follow taps across card re-renders.
let start=null, previous=null
const interactive=el=>el instanceof Element&&el.closest('input,textarea,select,[contenteditable="true"]')
const within=(a,b,px)=>Math.hypot(a.x-b.x,a.y-b.y)<px
document.addEventListener('touchstart',event=>{
 if(event.touches.length!==1||interactive(event.target)){start=previous=null;return}
 const t=event.touches[0]
 start={x:t.clientX,y:t.clientY,time:performance.now()}
},{capture:true,passive:true})
document.addEventListener('touchcancel',()=>{start=previous=null},{passive:true})
document.addEventListener('touchend',event=>{
 const t=event.changedTouches[0],time=performance.now()
 if(!start||event.touches.length||!t||time-start.time>400||!within(start,{x:t.clientX,y:t.clientY},12)){
  previous=start=null
  return
 }
 const tap={x:t.clientX,y:t.clientY,time}
 const duplicate=previous&&time-previous.time<340&&within(previous,tap,34)
 previous=tap;start=null
 if(duplicate&&event.cancelable)event.preventDefault()
},{capture:true,passive:false})
document.addEventListener('dblclick',e=>{
 if(!interactive(e.target)&&e.cancelable)e.preventDefault()
},{capture:true})
