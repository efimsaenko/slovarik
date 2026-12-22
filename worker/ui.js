const paths={person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',home:'M3 10L12 3L21 10V21H15V14H9V21H3Z',chart:'M4 20V13M11 20V4M18 20V9',gear:'M3 6H8M12 6H21M3 18H14M18 18H21M8 3H12V9H8ZM14 15H18V21H14Z',moon:'M20 15A9 9 0 0 1 9 3A9 9 0 1 0 20 15Z',sound:'M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',cards:'M4 6L17 3L18 6M6 9H21V21H6Z',arrow:'M3 12H21M14 5L21 12L14 19',sun:'M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12'}
const icon=k=>'<svg aria-hidden="true" focusable="false" style="user-select:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
const btn=(s,f,c='wide',a='')=>'<button class="'+c+'" onclick="'+f+'" '+a+'>'+s+'</button>',go=(s,k,c)=>btn(s,"location.hash='"+k+"'",c),bar=n=>'<div class="bar"><div style="width:'+n+'%"></div></div>',col=(a,b)=>'<div class="cols"><div>'+a+'</div><div>'+b+'</div></div>'
const pixel='<div class="pixel">'+[...'0000011000011100011100011101101101111110011011000'].map(x=>'<i style="background:'+(+x?'var(--a)':'transparent')+'"></i>').join('')+'</div>'
import {startRegistration,startAuthentication} from '@simplewebauthn/browser'
const main=document.querySelector('main'),nav=document.querySelector('nav')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const sign='<a class="wide cta" style="display:block;text-align:center;padding:14px;border-radius:12px;text-decoration:none;font-weight:600" target="_top" href="/signin-with-chatgpt?return_to=%2F">Войти через ChatGPT</a>'
let cards=[],s=null,locked=false,busy=false,shown=false,started=0,preview=0,notice='',swReady=false
document.body.classList.toggle('dark',localStorage.theme==='dark'||(!localStorage.theme&&matchMedia('(prefers-color-scheme:dark)').matches))
const call=async(path,data)=>{
 const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify(data)}:{})
 if(!r.ok)throw r.status
 return r.json()
}
async function run(fn){
 if(busy)return
 busy=true;notice='';main.setAttribute('aria-busy','true');const progressTimer=setTimeout(()=>document.body.classList.add('waiting'),900)
 try{await fn()}catch(e){
 if(e===401||e===423){finished=null;s=null;locked=e===423}
 else if(e===409){notice='Прогресс изменился. Обнови страницу перед ответом.'}
 else notice='Не удалось завершить действие. Проверь соединение и настройки устройства.'
 }finally{clearTimeout(progressTimer);document.body.classList.remove('waiting');main.removeAttribute('aria-busy');busy=false;render()}
}
async function refresh(){if(s?.guest){Object.assign(s,status(s,byRank,new Date()));return}s=await call('state');locked=false;if(s.accent)paint(s.accent)}
const time=t=>{let m=Math.max(1,Math.round((Date.parse(t)-Date.now())/60000));return m<60?m+' мин':m<1440?Math.round(m/60)+' ч':Math.round(m/1440)+' дн'}
import './touch.js'
import {stage,extra,undoAnswer,serialize,restore} from './progress.js'
import {topics} from './topics.js'
import {day} from './study.js'
const guestKey='slovarik-guest-3'
function guestProfile(){
 let p
 try{p=restore(localStorage.getItem(guestKey)||'{}')}catch{}
 if(!p?.mem)p={name:'',goal:10,mem:{},events:[],days:{},version:0}
 p.guest=true
 Object.assign(p,status(p,byRank,new Date()))
 return p
}
function persistGuest(){
 const {guest,name,goal,mem,days,events,accent,quiz,result,undo,undoCopy}=s
 try{localStorage.setItem(guestKey,serialize({guest,name,goal,mem,days,events,accent,quiz,result,undo,undoCopy,flags:s.flags,history:s.history,courses:s.courses,lastCourse:s.lastCourse,version:0}))}
 catch{notice='Устройству не удалось сохранить прогресс. Проверь свободное место.'}
}
const todayEvents=()=>s.events.filter(e=>day(new Date(e.at))===s.today)
const fmt=n=>n.toLocaleString('ru')
const duration=n=>!n?'0 мин':n<60?Math.ceil(n)+' с':n<3600?Math.floor(n/60)+' мин':Math.floor(n/3600)+' ч '+Math.floor(n%3600/60)+' мин'
const modes={learn:'Карточки',reverse:'Русский → английский',spell:'Написание',gap:'Пропущенное слово',errors:'Мои ошибки',round:'Ещё круг за сегодня',...Object.fromEntries(Object.entries(topics).map(([k,v])=>[k,v[0]]))}
const training=k=>Object.hasOwn(modes,k)||k==='drill'
const guestNote=()=>s.guest?'<div class="guest"><small>Гость · прогресс на этом устройстве</small></div>':''
let successMessage='',modeIndex=0,drill=[],drillTitle='',lastRoute='',feedback='',activeSeconds=0
function errors(){
 return [...new Set([...Object.keys(s.mem).filter(id=>stage(s.mem[id])==='hard').map(Number),...(s.result?.miss||[]).filter(id=>!s.mem[id])])]
}
function modeSelect(k){
 return '<div class="row trainingHead"><select aria-label="Режим тренировки" onchange="changeMode(this.value)">'+(k==='drill'?'<option value="drill">'+esc(drillTitle)+'</option>':'')+Object.entries(modes).map(([key,title])=>'<option '+(key===k?'selected':'')+' value="'+key+'">'+title+'</option>').join('')+'</select>'+btn('Завершить','finishSession()','plain green')+'</div>'
}
function changeMode(k){
 if(!training(k))return
 location.hash=k
}
function openDrill(ids,title){
 if(!ids.length)return
 drill=ids.slice()
 drillTitle=title;modeIndex=0;feedback=''
 location.hash='drill'
}
function initMode(k){
 modeIndex=0;feedback='';successMessage=''
 if(k==='learn'){
  const preferred=[...s.plan.waiting,...s.plan.fresh,...s.plan.ids,...Object.keys(s.mem).map(Number)]
  const offset=Number(sessionStorage.freeOffset||0)%cards.length
  const rest=byRank.filter(c=>c.rank>(s.result?.start||0))
  drill=[...new Set([...preferred,...rest.map(c=>c.id),...byRank.map(c=>c.id)])]
  modeIndex=offset
 }
 else if(k==='errors')drill=errors()
 else if(k==='round')drill=[...new Set(todayEvents().map(e=>e.id))]
 else if(k==='drill'){if(!drill.length)drill=byRank.map(c=>c.id)}
 else if(['reverse','gap','spell'].includes(k)){
  const first=[...new Set([...errors(),...todayEvents().map(e=>e.id),...Object.keys(s.mem).map(Number)])]
  const seen=new Set(first)
  drill=[...first,...byRank.filter(c=>!seen.has(c.id)).map(c=>c.id)]
 }
 if(!Object.hasOwn(topics,k))drill=drill.filter(id=>s.mem[id]?.paused!==s.today)
}
import {applyStudy} from './progress.js'
import {expressions} from './expressions.js'
const bands=['A1','A2','B1','B2','C1','C2']
const originalBands='B1 A2 B1 A2 A2 A2 A2 B1 A2 A2 A2 B1 B1 B2 B2 B1 B1 B1 B1 B1'.split(' ')
const phrases=[...topics.phrases[1].map((row,i)=>[...row,originalBands[i]]),...expressions]
let phraseLevel=''
function topicList(k){
 if(k!=='phrases')return topics[k][1]
 const level=phraseLevel||s.result?.level||'A2'
 const idx=Math.max(0,bands.indexOf(level))
 const result=phrases.filter(r=>r[4]===bands[Math.min(idx,4)])
 return level==='all'?phrases:result
}
function bandChoice(){
 const level=phraseLevel||s.result?.level||'A2'
 return '<label class="row"><small>Сложность выражений</small><select aria-label="Сложность выражений" onchange="pickBand(this.value)">'+['A1','A2','B1','B2','C1','all'].map(b=>'<option value="'+b+'" '+(b===(level==='До A1'?'A1':level==='C2'?'C1':level)?'selected':'')+'>'+(b==='all'?'Все':b==='C1'?'C1+':b)+'</option>').join('')+'</select></label>'
}
function language(){
 const r=s.result
 return '<div class="langLine">'+(r?go('<b>Лексика · '+esc(r.level)+'</b> · около '+fmt(r.size)+' слов →','result','wide selected'):assessmentLink())+'</div>'
}
function profile(){
 const history=(s.history||[]).slice().reverse()
 const days=Object.entries(s.days).filter(([,v])=>v.complete).map(([k])=>k).sort()
 let prev=0,best=0,chain=0
 for(const date of days){
  const at=Date.parse(date)
  chain=at-prev===86400000?chain+1:1
  best=Math.max(best,chain);prev=at
 }
 const achievements='<section><h2>Достижения</h2><p>Лучшая серия · '+best+' дн.<br>Выполнено планов · '+days.length+'<br>Рекорд за день · '+Math.max(0,...Object.values(s.days).map(d=>d.retained||0))+' новых слов по памяти</p></section>'
 return '<h1>Личный кабинет</h1>'+guestNote()+language()+(s.result?go('Пройти тест заново','retest'):'')+(s.result&&s.quiz?.answers.length<63?assessmentLink():'')+
 (history.length?'<details><summary>История тестов</summary>'+history.map(r=>'<p>'+new Date(r.at).toLocaleDateString('ru')+' · '+esc(r.level)+' · '+fmt(r.size)+' слов</p>').join('')+'</details>':'')+levelPanel()+achievements+streak()+settings()
}
function flagButtons(c){
 const f=s.flags?.[c.id]||{}
 return '<div class="row marks">'+['star','hard'].map((key,i)=>btn(i?(f.hard?'✓ Сложное':'Сложное'):(f.star?'★ В избранном':'☆ В избранное'),"markWord("+c.id+",'"+key+"')",f[key]?'selected':'plain','aria-pressed="'+!!f[key]+'"')).join('')+'</div>'
}
function markWord(id,flag){
 if(failed||busy)return
 s.flags??={}
 const f=s.flags[id]??={}
 f[flag]=!f[flag]
 enqueue('flag',{id,flag,on:f[flag]})
 const el=main.querySelector('.marks')
 if(el)el.outerHTML=flagButtons(cards[id-1])
}
function wordStatus(c){
 const m=s.mem[c.id]
 return m?.familiar?'familiar':m?stage(m):'new'
}
function myWords(){
 return '<section><div class="row"><h2>Мои слова</h2>'+btn('Все →','openGroup(-1)','plain green')+'</div><div class="grid">'+['known','learning','star','difficult','today','later','familiar','new'].map(k=>btn(states[k],"selectWords('"+k+"')",'')).join('')+'</div></section>'
}
function selectWords(k){filterStage=k;layer=-1;limit=60;queryText='';location.hash='words'}
function shortcuts(){
 return '<div class="grid quick">'+['star','later','today','known'].map(k=>btn(states[k],"selectWords('"+k+"')",k==='star'?'selected':'')).join('')+'</div>'
}
function planText(){
 const d=s.plan
 return '<div class="row"><b>Теперь знаю</b><b>'+d.earned+' / '+d.goal+'</b></div>'+bar(Math.min(100,d.earned/Math.max(1,d.goal)*100))+
 '<p>Просмотрено новых · '+d.seen+'<br>Осталось повторить · '+d.waiting.length+'</p>'+
 (d.checkedYesterday?'<p>Подтверждено за прошлые дни · '+d.retainedYesterday+' из '+d.checkedYesterday+'</p>':'')+
 (d.hold.length?'<small>На завтра · '+d.hold.length+'</small>':'')
}
function home(){
 const d=s.plan
 const plan='<section class="hero daily"><h2>'+(d.reached?'Цель достигнута':d.done?'Нет доступных слов':'План на сегодня')+'</h2>'+planText()+(d.done?go('Свободная тренировка','learn','wide cta'):go(d.reached?'Завершить повторы':d.ids.length?'Продолжить план':'Начать занятие','daily','wide cta'))+'<details><summary>Как устроен план</summary>Сначала открой незнакомое слово и добавь его в изучаемые. Когда оно вернётся, вспомни перевод и нажми «Теперь знаю». Только этот переход засчитывается в цель. Завтра проверь себя снова. «Уже знаю» не даёт балл к цели. До трёх показов слова в день.</details></section>'
 return guestNote()+'<h1>Сегодня</h1>'+language()+col(plan+shortcuts(),streak()+go('Выучить слова по частоте','groups','wide selected'))
}
function trainingMenu(){
 return '<h1>Тренировка</h1>'+go('Бесконечные карточки','learn','wide cta')+go('Выучить слова','groups','wide selected')+'<small>Выбери частотную группу или свой диапазон.</small>'+shortcuts()+'<section><h2>Ещё режимы</h2>'+Object.entries(modes).filter(([k])=>k!=='learn').map(([k,v])=>go(v,k)).join('')+'</section>'
}
let range=null
function groups(){
 const previous=s.lastCourse
 const button=(a,b)=>{
  const pos=s.courses?.[a+'-'+b]??a
  return btn('<span class="freqLabel"><b>'+fmt(a)+'–'+fmt(b)+'</b><small>'+(pos>b?'Пройдено':fmt(pos-a)+' из '+fmt(b-a+1))+'</small></span>'+bar(100*(pos-a)/(b-a+1)),'startRange('+a+','+b+')','range')
 }
 return go('← Тренировка','train','plain green')+'<h1>Выучить слова</h1><p>Начни с любой тысячи. Все слова доступны независимо от теста. Прогресс показывает просмотренные карточки.</p>'+
 (previous?'<h2>Последняя подборка</h2>'+button(...previous):'')+
 '<section><h2>Свой диапазон</h2><form onsubmit="startRange(+this.elements.lo.value,+this.elements.hi.value);return false"><div class="grid"><label>С номера<input class="wide" name="lo" type="number" min="1" max="10000" value="1" required></label><label>По номер<input class="wide" name="hi" type="number" min="1" max="10000" value="10000" required></label></div><small role="alert" id="rangeError"></small><button class="wide cta">Открыть</button></form></section>'+
 Array.from({length:10},(_,i)=>button(i*1000+1,(i+1)*1000)).join('')
}
function startRange(from,to){
 if(from>to){document.querySelector('#rangeError').textContent='Начало должно быть не больше конца';return}
 range=[from,to];location.hash='course'
}
function course(){
 const [from,to]=range||s.lastCourse||[1,1000]
 const cursor=s.courses?.[from+'-'+to]??from
 const back=go('← Частотные группы','groups','plain green')
 if(cursor>to)return back+'<section><h2>Диапазон пройден</h2><p>'+fmt(from)+'–'+fmt(to)+'</p>'+(to<10000?btn('Дальше с '+fmt(to+1),'continueRange('+(to+1)+')','wide cta'):'')+btn('Ещё круг без изменения прогресса','replayRange('+from+','+to+')')+go('К плану','home')+'</section>'
 const c=byRank[cursor-1]
 if(!started)started=Date.now()
 return back+'<div class="row"><b>'+fmt(from)+'–'+fmt(to)+'</b><small>'+fmt(cursor-from+1)+' из '+fmt(to-from+1)+'</small></div>'+bar((cursor-from)/(to-from+1)*100)+
 '<section class="study center"><div class="word">'+esc(c.word)+'</div>'+btn(icon('sound'),'speak('+c.id+')','selected','aria-label="Произнести"')+(shown?'<h2>'+esc(c.translation)+'</h2>':'')+'<div id="detail" data-card="'+c.id+'">'+detail(c,'course')+'</div>'+flagButtons(c)+'</section><div class="studyActions">'+
 (shown?btn('Добавить в изучаемые',"studyWord("+c.id+",'add')",'wide cta'):btn('Не знаю · показать перевод','reveal()','wide cta'))+
 btn('Уже знаю',"studyWord("+c.id+",'know')",'wide selected')+btn('Запомнить потом',"studyWord("+c.id+",'pass')")+'</div>'
}
function studyWord(id,kind){
 if(failed||busy)return
 const k=currentMode(),now=new Date(),data={id,kind,seconds:elapsed()}
 if(k==='course')[data.from,data.to]=range||s.lastCourse||[1,1000]
 else if(currentCard(k)?.id!==id)return
 if(!applyStudy(s,data,byRank,now))return
 Object.assign(s,updateToday(s,byRank,now))
 enqueue('study',data)
 shown=false;started=0
 if(k!=='course'){
  drill=drill.filter(x=>x!==id)
  if(k==='learn')sessionStorage.freeOffset=modeIndex%Math.max(1,drill.length)
  feedback=cards[id-1].word+' · вернётся завтра'
  if(!drill.length){location.hash='train';return}
  if(k==='drill'&&modeIndex>=drill.length){finishSession();return}
 }
 render();scrollTo(0,0)
}
Object.assign(window,{startRange,studyWord,continueRange(a){range=[a,Math.min(10000,a+999)];render()},replayRange(a,b){openDrill(byRank.slice(a-1,b).map(c=>c.id),'Повторение группы')}})

function sessionHeader(k){
 return modeSelect(k)+'<div class="row"><small>Свободная практика · без лимита</small><small>Ответов · '+sessionCards+'</small></div>'+(feedback?'<div class="lastAnswer">'+esc(feedback)+'</div>':'')
}
function dailyCard(){
 const d=s.plan,id=d.next
 if(!id)return '<section class="hero"><h1>'+(d.reached?'Цель достигнута':'На сегодня карточек больше нет')+'</h1>'+planText()+go('На главную','home','wide cta')+go('Тренироваться дальше','train')+undo()+'</section>'
 const c=cards[id-1],m=s.mem[id]
 if(!started)started=Date.now()
 const head='<div class="row"><b>Теперь знаю · '+d.earned+' из '+d.goal+'</b>'+go('К плану','home','plain green')+'</div>'+bar(Math.min(100,d.earned/Math.max(1,d.goal)*100))+
 (feedback?'<div class="lastAnswer" role="status">'+esc(feedback)+'</div>':'')
 const front='<div class="word">'+esc(c.word)+'</div>'+btn(icon('sound'),'speak('+id+')','selected','aria-label="Произнести"')
 const more='<div id="detail" data-card="'+id+'">'+detail(c,'daily')+'</div>'
 const follow=m&&(m.claim||m.confirmed||m.familiar||stage(m)==='known')
 const body='<small>'+(m?(follow?'Контроль · вспомни перевод':'Закрепление · вспомни перевод'):'Знакомство')+'</small>'+front+(shown?'<h2>'+esc(c.translation)+'</h2>':'')+more
 const actions=m?(shown?btn(follow?'Подтверждаю · помню':'Теперь знаю',"dailyAnswer('check')",'wide cta')+btn('Ещё не помню',"dailyAnswer('again')"):btn('Сверить перевод','reveal()','wide cta')):
 (shown?btn('Добавить в изучаемые',"dailyAnswer('add')",'wide cta'):btn('Не знаю · показать перевод','reveal()','wide cta')+btn('Уже знаю',"dailyAnswer('know')",'wide selected'))
 return head+'<section class="study center">'+body+flagButtons(c)+'</section><div class="studyActions">'+actions+btn('Запомнить потом',"dailyAnswer('pass')",'wide plain')+undo()+'</div>'
}
function dailyAnswer(kind){
 if(busy||failed||currentMode()!=='daily'||!s.plan.next)return
 const id=s.plan.next,c=cards[id-1],now=new Date()
 if(['check','again','add'].includes(kind)&&!shown)return
 const data={kind:kind==='again'?'check':kind,id,grade:kind==='know'?'easy':kind==='check'?'good':'again',seconds:elapsed()}
 gradeCard(s,data,now)
 if(!s.guest)s.undo=true
 Object.assign(s,updateToday(s,byRank,now))
 feedback=c.word+' · '+(s.plan.hold.includes(id)?'на завтра':kind==='add'?'добавлено':kind==='know'?'знакомо':kind==='check'?(s.events.at(-1).credit?'+1 к цели':'подтверждено'):'повторим')
 shown=false;started=0
 enqueue('daily',data);render();scrollTo(0,0)
}

Object.assign(window,{markWord,selectWords,dailyAnswer,pickBand(b){phraseLevel=b;modeIndex=0;shown=false;started=0;render()}})

function currentCard(k){

 if(k==='demo')return cards[preview]
 if(Object.hasOwn(topics,k))return null
 const ids=drill
 return ids.length?cards[ids[modeIndex%ids.length]-1]:null
}
function emptyPractice(k){
 return modeSelect(k)+'<section><h2>'+(k==='errors'?'Ошибок пока нет':'За сегодня ещё нет карточек')+'</h2><p>'+(k==='errors'?'Сюда попадут слова из теста и карточки с ответом «Забыл».':'Начни с основной тренировки. Потом можно пройти сегодняшние слова ещё раз.')+'</p>'+go('Учить слова','learn','wide cta')+'</section>'
}
function scoreButtons(real){
 const hints=real?s.intervals.map(time):['Повторим','Верно','Сразу']
 return '<div class="row answers">'+['Забыл','Помню','Легко'].map((t,i)=>btn('<small>'+hints[i]+'</small>'+t,'rate('+i+')',i===2?'selected':'')).join('')+'</div>'
}
function topicCard(k){
 const list=topicList(k),row=list[modeIndex%list.length],verb=k==='verbs'
 const [prompt,answer]=row
 if(!started)started=Date.now()
 const en=row[verb?3:2],ru=row[verb?4:3]
 return sessionHeader(k)+(k==='phrases'?bandChoice():'')+'<section class="study center"><small>'+(verb?'Вспомни вторую и третью формы':'Вспомни перевод')+' · '+(modeIndex%list.length+1)+' / '+list.length+'</small><h1 class="word">'+esc(prompt)+'</h1>'+btn(icon('sound'),'topicAudio(false)','plain green','aria-label="Произнести"')+(shown?'<h2>'+esc(answer)+'</h2>'+(verb?esc(row[2]):'')+'<div class="usage"><p>'+esc(en)+'<br><small>'+esc(ru)+'</small></p>'+(row[5]?'<details><summary>Пример Tatoeba</summary><small>'+esc(row[5])+' · CC BY 2.0 FR</small></details>':'')+btn(icon('sound')+' Пример','topicAudio(true)','plain green')+'</div>':btn('Показать ответ','reveal()','wide cta'))+'</section><div class="studyActions">'+(shown?scoreButtons(false):'')+'</div>'
}
function currentMode(){return location.hash.slice(1)}
function rate(i){
 if(!shown||failed||busy)return
 const k=currentMode()

 const topic=Object.hasOwn(topics,k),item=topic?topicList(k)[modeIndex%topicList(k).length]:currentCard(k)
 if(!item)return
 const data={grade:['again','good','easy'][i],seconds:elapsed()}
 const at=new Date()
 track(topic?{word:item[0],translation:item[1]}:item,data);extra(s,data,at);Object.assign(s,updateToday(s,byRank,at))
 enqueue('practice',data)
 if(i===0&&!topic&&k!=='learn'&&k!=='drill'&&drill.length>2){
  const pos=modeIndex%drill.length
  drill.splice(pos,1);drill.splice(Math.min(drill.length,pos+3),0,item.id)
 }else modeIndex++
 if(k==='learn')sessionStorage.freeOffset=modeIndex%drill.length
 if(k==='drill'&&modeIndex>=drill.length){finishSession();return}
 feedback=(topic?item[0]:item.word)+' · '+['ещё потренируем','помню','легко'][i]
 shown=false;started=0;render();scrollTo(0,0)
}
function topicAudio(example){
 const list=topicList(currentMode()),row=list[modeIndex%list.length]
 if(!window.speechSynthesis)return
 const u=new SpeechSynthesisUtterance(example?row[currentMode()==='verbs'?3:2]:row[0]);u.lang='en-GB';speechSynthesis.cancel();speechSynthesis.speak(u)
}
function elapsed(){const seconds=activeSeconds+(started?(Date.now()-started)/1000:0);activeSeconds=0;return seconds}
Object.assign(window,{changeMode,rate,topicAudio})

const undo=()=>s?.undo?btn('↶ Отменить ответ',"save('undo')",'wide plain'):''
const packRequests=new Map()
function loadMaterial(id){
 const number=Math.floor((id-1)/500)
 if(!packRequests.has(number)){
  const request=call('materials/'+number+'?v=3').then(rows=>{
   rows.forEach(([word,translation,ipa,example,ru,source,synonyms,hint,check],i)=>{
    const card=cards[500*number+i]
    if(card?.word!==word)throw Error('Колода обновилась')
    Object.assign(card,{translation,ipa,example,ru,source,synonyms,hint,check})
   })
  }).catch(e=>{packRequests.delete(number);throw e})
  packRequests.set(number,request)
 }
 return packRequests.get(number)
}
function loadVisibleMaterial(k){
 const slot=document.getElementById('detail')
 const id=Number(slot?.dataset.card)||(k==='home'&&s?.plan.next)
 if(!id)return
 if(cards[id-1]?.ipa)return
 loadMaterial(id).then(()=>{
  if(!slot?.isConnected)return
  const c=cards[id-1]
  slot.innerHTML=detail(c,k)
  if(k==='gap'&&!shown){
   const prompt=document.querySelector('#question')
   prompt.textContent=gapText(c)
  }
 }).catch(()=>{
  if(slot?.isConnected)slot.innerHTML='<small>Не удалось загрузить пример.</small>'+btn('Повторить','renderCard()','wide plain')
 })
}
const gapText=c=>c.example?.replace(new RegExp('\\b'+c.word+'\\b','gi'),'_____')||'Загружаю пример…'
function example(c){
 if(c.word==='home')return '<p>My home is near the park.<br><small>Мой дом рядом с парком.</small></p><p>Let’s go home.<br><small>Пойдём домой.</small></p><p>I’m at home.<br><small>Я дома.</small></p>'
 const line=esc(c.example).replace(new RegExp('\\b'+c.word+'\\b','gi'),'<strong class="green">$&</strong>')
 return '<p>'+line+'<br><span class="ru">'+esc(c.ru)+'</span></p>'
}
function detail(c,k){
 const rev=['reverse','spell','gap'].includes(k)
 if(!shown&&rev)return ''
 if(!c.ipa)return '<small>Загружаю транскрипцию…</small>'
 let html='<div class="ipa">['+esc(c.ipa)+']</div>'
 if(!shown)return html
 const machine=c.source&&!c.source.includes(' & ')
 const credit=esc(c.source).replace(/#(\d+)/g,'<a target="_blank" rel="noopener" href="https://tatoeba.org/en/sentences/show/$1">#$1</a>')
 html+='<div class="usage">'+example(c)+btn(icon('sound')+' Пример','playExample('+c.id+')','plain green')+'</div>'
 if(machine)html+='<small>Машинный перевод примера</small>'
 if(c.check)html+='<p class="muted">Основной перевод требует проверки</p>'
 if(c.synonyms.length)html+='<div class="syn"><small>Близкие слова в отдельных значениях</small><br>'+c.synonyms.map(esc).join(' · ')+'</div>'
 html+='<details><summary>Ассоциация</summary><p>'+esc(c.hint)+'</p></details>'
 if(credit)html+='<details class="credits"><summary>Источник примера</summary>Tatoeba · '+credit+' · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</a></details>'
 return html
}
Object.assign(window,{renderCard:()=>render(),playExample(id){
 if(!window.speechSynthesis)return
 const c=cards[id-1]
 const speech=new SpeechSynthesisUtterance(c.word==='home'?'My home is near the park. Let’s go home. I’m at home.':c.example)
 speech.lang='en-GB';speechSynthesis.cancel();speechSynthesis.speak(speech)
}})
function card(k){
 
 if(Object.hasOwn(topics,k))return topicCard(k)
 const real=false,c=currentCard(k)
 if(!c)return modeSelect(k)+'<section><h2>Нет доступных слов</h2><p>Отложенные карточки вернутся завтра.</p>'+go('Выбрать тренировку','train')+'</section>'
 const rev=k==='reverse'||k==='spell',gap=k==='gap'
 const prompt=gap?gapText(c):rev?c.translation:c.word
 if(!started)started=Date.now()
 const play=(!rev&&!gap)||shown?btn(icon('sound'),'speak('+c.id+')','selected','aria-label="Произнести слово"'):''
 const field=!shown&&['spell','gap'].includes(k)?'<input id="entry" placeholder="Ответ по-английски" class="wide" spellcheck="false" autocorrect="off">':''
 const answer=shown?'<h2>'+esc(rev||gap?c.word:c.translation)+'</h2><div id="comparison"></div>':''
 const footer=k==='demo'?'':(shown?scoreButtons(real):'')+btn('Запомнить потом',"studyWord("+c.id+",'pass')",'wide plain')
 return (k==='demo'?go('Назад к словам','words','plain green'):sessionHeader(k))+
 '<section class="center study"><span class="label selected">'+(real?(s.mem[c.id]?'Повторение':'Новое слово'):'Практика')+'</span>'+
 '<div class="word" id="question" style="overflow-wrap:anywhere;font-size:'+(gap||prompt.length>12?22:38)+'px">'+esc(prompt)+'</div>'+play+answer+
 '<div id="detail" data-card="'+c.id+'">'+detail(c,k)+'</div>'+field+(shown?'':btn(rev||gap?'Проверить':'Показать перевод','reveal()','wide cta'))+
 flagButtons(c)+'</section><div class="studyActions">'+footer+(real?undo():'')+'</div>'
}
let period=7,filterStage='',queryText='',limit=60,hits=[]
const states={known:'Выученные',learning:'Изучаемые',star:'Избранные',difficult:'Сложные',today:'За сегодня',later:'Запомнить потом',familiar:'Уже знаю',hard:'Нужен повтор',new:'Не проверено'}
function counts(group){
 const n={known:0,learning:0,hard:0,new:0,familiar:0}
 for(const c of group)n[wordStatus(c)]++
 return n
}
function stats(){
 const end=Date.parse(s.today+'T00:00:00Z')
 const days=Array.from({length:period},(_,i)=>s.days[new Date(end-i*86400000).toISOString().slice(0,10)]||{})
 const sum=k=>days.reduce((a,d)=>a+(d[k]||0),0)
 const n=counts(cards)
 const totals='<section><div class="row">'+[1,7,30].map((p,i)=>btn(['Сегодня','7 дней','30 дней'][i],'setPeriod('+p+')',p===period?'selected':'plain')).join('')+'</div><h1>'+duration(sum('seconds'))+'</h1><p>Теперь знаю · '+sum('learned')+'<br>Повторов · '+sum('repeats')+'<br>Дополнительных ответов · '+sum('practice')+'</p><small>'+(sum('repeats')?'Вспомнил при повторении '+sum('correct')+' из '+sum('repeats'):'Для точности нужны ответы на повторениях')+'</small></section>'
 const rows=Array.from({length:10},(_,i)=>{
 const a=i*1000,m=counts(byRank.slice(a,a+1000))
 return btn('<span class="freqLabel"><b>'+fmt(a+1)+'–'+fmt(a+1000)+'</b><small>Начато '+(1000-m.new)+' / 1 000</small></span><span class="freqBar">'+[m.known+m.familiar,m.learning,m.hard].map(x=>'<i style="width:'+x/10+'%"></i>').join('')+'</span><small>Выучено '+m.known+' · Знакомо '+m.familiar+' · Учу '+(m.learning+m.hard)+'<br>Не просмотрено '+m.new+'</small>'
,'openGroup('+i+')','range')
 }).join('')
 return '<h1>Статистика</h1>'+language()+'<section><h2>Прогресс в приложении</h2><p>Знаю с самого начала · '+fmt(n.familiar)+'<br>Выучено и закреплено · '+fmt(n.known)+'<br>Изучаю · '+fmt(n.learning+n.hard)+'<br>Не просмотрено · '+fmt(n.new)+'</p><small>Из изучаемых на потом · '+Object.values(s.mem).filter(m=>m.paused).length+'. Оценка теста не меняет статусы карточек.</small></section>'+myWords()+totals+levelPanel()+streak()+'<section><h2>Частотные группы</h2>'+go('Выучить слова','groups','wide selected')+rows+'</section>'
}
function wordList(q=''){
 queryText=q
 const query=q.trim().toLowerCase()
 const group=layer<0?byRank:byRank.slice(layer*1000,layer*1000+1000)
 const today=new Set(s.plan.ids)
 const match=c=>!filterStage||(filterStage==='later'?s.mem[c.id]?.paused:filterStage==='star'?s.flags?.[c.id]?.star:filterStage==='difficult'?s.flags?.[c.id]?.hard||wordStatus(c)==='hard':filterStage==='today'?today.has(c.id):filterStage==='learning'?['learning','hard'].includes(wordStatus(c)):wordStatus(c)===filterStage)
 hits=group.filter(c=>match(c)&&(!query||c.word.includes(query)||c.translation.toLowerCase().includes(query)))
 if(query)hits.sort((a,b)=>Number(b.word===query)-Number(a.word===query))
 return (hits.length?btn('Тренировать · '+fmt(hits.length),'startGroup()','wide cta'):'<p>Ничего не найдено</p>')+hits.slice(0,limit).map(c=>btn('<b>'+esc(c.word)+'</b> · '+esc(c.translation)+'<br><small>'+states[wordStatus(c)]+'</small>','practice('+(c.id-1)+')','range')).join('')+(limit<hits.length?btn('Показать ещё','moreWords()'):'')
}
function words(){
 return go('← Статистика','stats','plain green')+'<h1>'+(layer<0?'Мои слова':fmt(layer*1000+1)+'–'+fmt(layer*1000+1000))+'</h1><input class="wide" aria-label="Поиск" placeholder="Слово или перевод" value="'+esc(queryText)+'" oninput="searchWords(this.value)"><select class="wide" aria-label="Статус" onchange="pickStage(this.value)"><option value="">Все статусы</option>'+Object.entries(states).map(([v,t])=>'<option value="'+v+'" '+(v===filterStage?'selected':'')+'>'+t+'</option>').join('')+'</select><div id="hits">'+wordList(queryText)+'</div>'
}
Object.assign(window,{openGroup(i){layer=i;limit=60;queryText=filterStage='';location.hash='words'},setPeriod(n){period=n;render()},pickStage(v){filterStage=v;limit=60;window.searchWords(queryText)},moreWords(){limit+=60;window.searchWords(queryText)},startGroup(){openDrill(hits.map(c=>c.id),'Моя подборка')}})

function settings(){
 if(s.guest)return '<h2>Настройки</h2>'+installHelp()+appearance()+'<section><label>Имя<input id="nickname" maxlength="30" value="'+esc(s.name)+'"></label><label>Выучить за день · до 10<input type="number" id="goal" min="0" max="10" required value="'+Math.min(10,s.goal)+'"></label>'+btn('Сохранить','prefs()','wide cta')+'</section>'
 return '<h2>Настройки</h2>'+installHelp()+appearance()+(s?'<section><label>Имя<input id="nickname" class="wide" maxlength="30" value="'+esc(s.name)+'"></label><hr><label class="row">Выучить за день · до 10 <input id="goal" type="number" min="0" max="10" required value="'+Math.min(10,s.goal)+'"></label>'+btn('Сохранить','prefs()','wide cta')+'</section><section><h2>Быстрый доступ</h2><p>После входа через ChatGPT профиль можно защитить ключом устройства. Через 15 минут потребуется разблокировка. Сохрани ключ в связке ключей для доступа с других устройств.</p><small>При потере всех ключей доступ к профилю будет утрачен.</small>'+btn(s.keys?'Добавить ключ':'Настроить ключ доступа','auth(true)','wide selected')+(s.keys?btn('Заблокировать','lock()'):'')+'<a href="/signout-with-chatgpt?return_to=%2F" target="_top" style="display:block;margin-top:16px;color:var(--g)">Выйти из ChatGPT на сайте</a></section>':sign)+'<section><h2>Проверка уведомлений</h2><p>На iPhone добавь сайт на экран «Домой» и открой с иконки. Проверка покажет одно локальное уведомление. Ежедневная доставка пока не подключена.</p>'+btn('Проверить на устройстве','testNotice()')+'</section>'
}
function render(){
 const k=location.hash.slice(1)||'home'
 if(s&&cards.length&&lastRoute!==k){
  if(training(k)&&!training(lastRoute))beginSession()

  lastRoute=k;activeSeconds=started=0;shown=false
  Object.assign(s,status(s,byRank,new Date()))
  if(training(k))initMode(k);if(k==='daily'){feedback=''}
 }
 main.innerHTML='<header><a class="brand" href="#home" aria-label="Словарик — на главную"><span class="logo">'+icon('book')+'</span><strong>Словарик</strong></a><aside>'+btn(icon(document.body.classList.contains('dark')?'sun':'moon'),'theme()','plain','aria-label="Тема"')+btn(icon('person'),"location.hash='settings'",'plain','aria-label="Личный кабинет"')+'</aside></header><div role="status">'+esc(notice)+'</div>'+(['home','test','retest'].includes(k)&&s?banner():'')+'<div class="'+(k==='home'?'':'focus')+'">'+(locked?'<h1>Словарик закрыт</h1>'+btn('Разблокировать','auth(false)','wide cta')+'<p><a class="green" href="/signout-with-chatgpt?return_to=%2F">Сменить аккаунт</a></p>':!cards.length||!s?btn('Повторить','location.reload()'):['test','retest'].includes(k)?assessment():k==='summary'?results():k==='result'?report():k==='words'?words():k==='stats'?stats():k==='settings'?profile():k==='groups'?groups():k==='train'?trainingMenu():k==='course'?course():k==='daily'?dailyCard():(training(k)||k==='demo')?card(k):home())+'</div>'
 loadVisibleMaterial(k)
 if(k==='settings'&&s&&!locked)main.insertAdjacentHTML('beforeend','<footer><a class="muted" href="/credits" target="_blank">Источники и лицензии</a> · <a class="muted" href="https://github.com/efimsaenko/slovarik" rel="noopener" target="_blank">GitHub проекта</a></footer>')
 paint(accent);if(k==='result')main.querySelector('h1')?.classList.add('finish')
 nav.innerHTML=['home','train','stats'].map((x,i)=>go(icon(['home','book','chart'][i])+['Сегодня','Тренировка','Статистика'][i],x,(k===x||i===0&&k==='daily'||i===1&&(training(k)||['course','groups'].includes(k))||i===2&&['words','demo'].includes(k))?'selected':'')).join('')
}
function reveal(){
 const entry=document.querySelector('#entry')?.value
 shown=true;render()
 if(entry!=null)document.querySelector('#comparison').textContent=entry.trim().toLowerCase()===currentCard(currentMode()).word?'Верно!':'Твой ответ · '+entry
}
import {gradeCard,updateToday,status} from './progress.js'
let pending=[],flushing=false,failed=false
const syncStatus=document.createElement('div')
syncStatus.hidden=true;syncStatus.className='sync-status'
syncStatus.setAttribute('role','status')
document.body.append(syncStatus)
function syncMessage(){
 syncStatus.replaceChildren()
 syncStatus.hidden=!pending.length
 if(!pending.length)return
 if(failed){
  syncStatus.textContent='Не удалось подтвердить сохранение. '
  const b=document.createElement('button')
  b.textContent='Повторить';b.onclick=()=>{failed=false;flush()}
  syncStatus.append(b)
 }else syncStatus.textContent='Сохраняю…'
}
window.addEventListener('beforeunload',event=>{
 if(pending.length){event.preventDefault();event.returnValue=true}
})
function enqueue(action,data){
 if(s.guest){persistGuest();return}
 const tail=pending.at(-1)
 if(action==='assessment'&&tail?.action===action&&pending.length>1&&tail.data.seed===data.seed){
  tail.data=data
  return
 }
 pending.push({action,data,version:s.version})
 s.version++
 syncMessage()
 void flush()
}
async function flush(){
 if(flushing||failed)return
 flushing=true
 try{
  while(pending.length){
   const {action,data,version}=pending[0]
   const res=await call(action,{...data,version,compact:true})
   pending.shift();if(res.memory&&!pending.some(x=>x.data.id===data.id))s.mem[data.id]=res.memory
   if(!pending.length&&res.today!==s.today)await refresh()
  }
}catch(e){
  if(e===401||e===423){
   pending=[];finished=null;s=null;locked=e===423;notice='Сеанс завершён. Проверь последние ответы после входа.';render()
  }else if(e===409){
   try{
    await refresh()
    pending=[]
    shown=false;started=0
    beginSession();notice='Данные изменились. Загружен сохранённый прогресс. Проверь последний ответ.'
    render()
   }catch{failed=true}
  }else failed=true
 }finally{flushing=false;syncMessage()}
}
function save(action,data={}){
 if(!s||busy||failed)return
 if(action==='undo'){
  successMessage=feedback=''
  if(s.guest){const now=new Date();if(undoAnswer(s,now)){Object.assign(s,updateToday(s,byRank,now));persistGuest();shown=false;started=0;render()}return}
  if(pending.length){
   const current=location.hash
   syncStatus.textContent='Сохраняю перед отменой…'
   const wait=()=>{if(failed||!s||location.hash!==current)return;if(pending.length)setTimeout(wait,80);else if(s.undo)save('undo')}
   setTimeout(wait,80);return
  }
  return run(async()=>{s=await call('undo',{version:s.version});shown=false;started=0})
 }
 const now=new Date()
 if(action==='settings'){
  Object.assign(s,data)
  localStorage.accent=accent
 }else return
 Object.assign(s,updateToday(s,byRank,now))
 shown=false;started=0;notice=''
 enqueue(action,data)
 scrollTo(0,0);if(action==='settings')location.hash='home'
 render()
}
function prefs(){const g=document.querySelector('#goal');if(g.reportValidity())save('settings',{accent,name:document.querySelector('#nickname').value,goal:g.valueAsNumber})}
function auth(register){run(async()=>{
 const optionsJSON=await call('challenge',{register})
 const response=await (register?startRegistration:startAuthentication)({optionsJSON})
 await call('verify',{response});await refresh();location.hash='home'
})}
function testNotice(){run(async()=>{
 if(!swReady||!('PushManager' in window)||!('Notification' in window)){notice='Web Push здесь недоступен. Проверь установку приложения и разрешения.';return}
 if(await Notification.requestPermission()!=='granted'){notice='Уведомления отключены';return}
 await (await navigator.serviceWorker.ready).showNotification('Словарик',{body:'Проверка уведомлений на устройстве'})
 notice='Отправлено локальное уведомление'
})}
Object.assign(window,{auth,testNotice,prefs,reveal,save,lock:()=>run(async()=>{finished=null;await call('lock',{});s=null;locked=true}),reloadState:()=>run(refresh),
 theme(){localStorage.theme=document.body.classList.toggle('dark')?'dark':'light';paint(accent);document.querySelector('header button').innerHTML=icon(localStorage.theme==='dark'?'sun':'moon')},
 speak(id){if(!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(cards[id-1].word);u.lang='en-GB';speechSynthesis.speak(u)},
 filter(q){document.querySelectorAll('.list').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(q.toLowerCase()));document.querySelectorAll('.list').forEach(b=>b.style.display=b.hidden?'none':'flex')},
 advance(){preview=(preview+1)%cards.length;shown=false;render()},
 practice(i){preview=i;location.hash='demo'}})
window.onhashchange=()=>{selfCheck=false;shown=false;started=0;render();scrollTo(0,0)}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started)activeSeconds+=(Date.now()-started)/1000;started=0;if(!document.hidden&&!busy&&!pending.length)run(refresh)})
document.addEventListener('keydown',e=>{if(e.repeat||!s||!training(currentMode()))return;if(e.key==='Enter'&&e.target.id==='entry'){reveal();return}if(e.target.matches('input,button,select'))return
 if(e.key===' '){e.preventDefault();reveal()}else if(['1','2','3'].includes(e.key))rate(+e.key-1);})
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').then(()=>swReady=true).catch(()=>swReady=false)
run(async()=>{
 const [data,profile]=await Promise.all([call('cards?v=3'),call('state').then(value=>({value}),error=>({error}))])
 cards=data;byRank=[...cards].sort((a,b)=>a.rank-b.rank)
 if(profile.error===401){s=guestProfile();if(s.accent)paint(s.accent);return}
 if(profile.error)throw profile.error
 s=profile.value;if(s.accent)paint(s.accent)
 })
import {week} from './week.js'
const flame='<svg viewBox="0 0 32 36" aria-hidden="true"><path fill="currentColor" d="M14 1c8 2 12 10 10 16 2-1 3-3 4-5 7 15-3 23-12 23C4 35-2 23 5 13c0 3 2 5 3 6C7 11 17 10 14 1Z"/><path fill="white" opacity=".58" d="M16 33c-6 0-9-6-5-11l2 3c0-5 4-6 4-10 8 9 7 18-1 18Z"/></svg>'
function streak(){
 const {count,done,dates}=week(s.days,s.today)
 const title=done?(count===1?'Первый день серии!':'Серия продолжается!'):count?'Сохрани серию':'Начни серию'
 const left=Math.max(0,s.plan.goal-s.plan.earned)
 const text=done?'Возвращайся завтра, чтобы продолжить.':left||s.plan.waiting.length?'До цели · новых слов '+left+', повторов '+s.plan.waiting.length:'Проверь слова по памяти.'
 const items=dates.map((dt,i)=>{
  const ok=s.days[dt]?.complete
  return '<div class="weekday '+(dt===s.today?'current ':'')+(ok?'hit':dt<s.today?'past':'')+'" aria-label="'+dt+' '+(ok?'выполнено':dt===s.today?'сегодня':'без отметки')+'"><span>'+(ok?flame:dt===s.today?'•':'')+'</span>'+['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i]+'</div>'
 }).join('')
 return '<section class="streak"><div class="row"><div><h2>'+title+'</h2><small>'+text+'</small></div><div class="fire" aria-label="Дней подряд '+count+'">'+flame+'<b>'+count+'</b></div></div><div class="week">'+items+'</div><details><summary>Как считается серия</summary><small>Выполни план новых слов и все назначенные повторения до полуночи по Москве. Серия сохраняется до конца следующего дня. Пропущенный день обнуляет счётчик.</small></details></section>'
}

import {testPlan,score} from './quiz.js'
let guestQuiz,guestResult,quizSeed,steps=[],selfCheck=false,layer=-1
function quizState(){return s?s.quiz:guestQuiz}
function resultState(){return s?s.result:guestResult}
function getSteps(q){
 if(quizSeed!==q){steps=testPlan(cards,q.seed,q.answers,q.method);quizSeed=q}
 return steps
}
function assessmentLink(){
 const q=quizState(),r=resultState()
 if(q&&q.answers.length<63)return go('Продолжить тест · '+q.answers.length+' / 63','test','wide selected')
 return go(r?'Лексика · '+r.level+' · около '+r.size.toLocaleString('ru')+' слов':'Определить уровень лексики',r?'result':'test','wide selected')
}
function intro(){
 return '<h1>Сколько слов ты знаешь?</h1><p>63 коротких задания · около 6 минут</p><section><h2>Проверим знание слов</h2>Выбирай перевод из четырёх вариантов. Если не знаешь слово, нажми «Не знаю». Каждый вопрос учитывается.<hr>Есть три выдуманных слова. Если слово незнакомо, выбирай «Не знаю».<hr><small>Это ориентир для выбора карточек. Речь и грамматика не проверяются.</small></section>'+(s.guest?'<small>Ответы сохраняются только в этом браузере.</small>':s?'<small>Ответы сохраняются в профиле. Дневной план не изменится.</small>':'<p>Гостевой результат действует до перезагрузки. Чтобы сохранить тест и учиться по результату, войди перед началом.</p>'+sign)+btn('Начать тест','beginTest()','wide cta')
}
function assessment(){
 const q=quizState()
 if(!q||location.hash==='#retest')return intro()
 const list=getSteps(q),i=q.answers.length,item=list[i]
 if(!item)return report()
 const word=item.fake||cards[item.id-1].word
 const actions=item.options?item.options.map(id=>btn(esc(cards[id-1].translation),'answerTest('+id+','+i+')')).join('')+btn('Не знаю','answerTest(0,'+i+')','wide plain'):
 selfCheck?'<p>'+esc(item.fake?'Выдуманное слово':cards[item.id-1].translation)+'</p>'+btn('Именно это я вспомнил','answerTest(1,'+i+')','wide selected')+btn('Ошибся','answerTest(0,'+i+')'):
 btn('Помню','checkMeaning()','wide selected')+btn('Не знаю','answerTest(0,'+i+')')
 return '<div class="row"><b>Тест лексики</b><small>'+(i+1)+' / '+list.length+'</small></div>'+bar(i/list.length*100)+'<section class="center"><small>'+(item.options?'Выбери перевод':'Можешь вспомнить значение?')+'</small><h1 class="word" style="font-size:clamp(23px,7vw,34px);overflow-wrap:anywhere">'+esc(word)+'</h1>'+actions+'</section>'+go('Вернуться на главную','home','wide plain')
}
async function record(q){
 if(failed)return
 if(s){
  s.quiz=q
  if(q.answers.length===63){
   s.result={...score(cards,getSteps(q),q.answers),method:q.method||1,at:new Date()}
   s.history=[...(s.history||[]),{level:s.result.level,size:s.result.size,at:s.result.at}].slice(-20)
   Object.assign(s,status(s,byRank,new Date()))
  }
  enqueue('assessment',q)
 }
 else {guestQuiz=q;if(q.answers.length===63)guestResult=score(cards,getSteps(q),q.answers)}
 selfCheck=false
 location.hash=q.answers.length===63?'result':'test'
 scrollTo(0,0)
}
Object.assign(window,{
 beginTest:()=>run(()=>record({method:2,seed:crypto.getRandomValues(new Uint32Array(1))[0],answers:[]})),
 checkMeaning(){selfCheck=true;render()},
 answerTest(a,i){
  const q=quizState()
  if(!q||i!==q.answers.length||busy)return
  run(()=>record({...q,answers:[...q.answers,a]}))
 },
 switchLayer(value){layer=Number(value);render()},
 searchWords(q){document.querySelector('#hits').innerHTML=wordList(q)}
})
function report(){
 const r=resultState()
 if(!r)return intro()
 return '<small>Ориентировочная оценка лексики</small><h1>'+r.level+' · около '+r.size.toLocaleString('ru')+' слов</h1><p>Из 10 000 слов в подборке. Погрешность короткого теста может быть большой.</p>'+(s?go(!s.plan.done?'Начать занятие':'К плану на сегодня',s.plan.done?'home':'daily','wide cta'):go('Попробовать карточки','demo','wide cta'))+'<section><h2>Проверка перевода</h2>'+r.marks.map((n,i)=>'<div class="row"><b>'+['A1','A2','B1','B2','C1','C2'][i]+'</b><small>'+n+' из 5</small></div>'+bar(20*n)).join('')+'</section><section><h2>По частотности</h2>'+r.layers.map((n,i)=>'<div class="row"><span>'+(i*1000+1)+' – '+(i+1)*1000+'</span><b>'+n+' из 3</b></div>').join('')+'<hr><small>Ложных узнаваний · '+r.falseHits+' из 3</small></section><details><summary>Как получился результат</summary>Уровень определяется по группам, где правильно выбрано минимум 4 перевода из 5, начиная с A1 и до первой непройденной группы. '+(r.method===2?'Для оценки запаса учитываем 30 заданий по частотным группам. Из правильных ответов вычитаем треть неверно выбранных переводов с поправкой на угадывание. «Не знаю» даёт ноль.':'Оценка основана на 30 самооценках по прежней методике.')+' Это экспериментальная шкала, без сертификации CEFR.</details><section><h2>Слова для практики · '+r.miss.length+'</h2>'+r.miss.slice(0,12).map(id=>'<p>'+esc(cards[id-1].word)+' — '+esc(cards[id-1].translation)+'</p>').join('')+'</section>'+go('Пройти заново','retest')
}

let byRank=[]


import {palettes} from './palettes.js'
let accent=Object.hasOwn(palettes,localStorage.accent)?localStorage.accent:'forest'
function paint(key){
 if(!Object.hasOwn(palettes,key))return
 accent=key
 const dark=document.body.classList.contains('dark')
 const [name,light,text,night,bright,surface,shade]=palettes[key]
 const a=dark?night:light
 const vars={a,g:dark?bright:text,soft:a+(dark?'23':'17'),s:dark?shade:surface}
 for(const [k,v] of Object.entries(vars))document.body.style.setProperty('--'+k,v)
 document.querySelector('meta[name=theme-color]').content=a
 for(const el of document.querySelectorAll('[data-accent]')){
  el.setAttribute('aria-pressed',el.dataset.accent===key)
  el.querySelector('i').style.background=palettes[el.dataset.accent][dark?3:1]
 }
 const label=document.querySelector('#accentLabel')
 if(label)label.textContent=name
}
function appearance(){
 return '<section><div class="row"><h2>Палитра</h2><small id="accentLabel">'+palettes[accent][0]+'</small></div><div class="colors">'+Object.entries(palettes).map(([k,p])=>btn('<i aria-hidden="true"></i>'+p[0],"chooseColor('"+k+"')",'swatch','data-accent="'+k+'"')).join('')+'</div><div class="hero sample"><b>Так выглядит твой план</b>'+bar(65)+'<span class="green">Повторения · 13 из 20</span></div><small>'+(s?'Нажми «Сохранить», чтобы применить цвет на всех устройствах.':'Цвет сохраняется на этом устройстве.')+'</small></section>'
}
window.chooseColor=k=>{paint(k);if(!s)localStorage.accent=k}


function installHelp(){
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return ''
 const apple='<h3>iPhone · Safari</h3><ol><li>Открой сайт в Safari и нажми «Поделиться» (квадрат со стрелкой вверх). Иногда кнопка в меню «…».</li><li>Прокрути список и выбери «На экран Домой». Если пункта нет, открой «Изменить действия».</li><li>Включи «Открывать как веб-приложение», если есть такой переключатель. Нажми «Добавить».</li></ol>'
 const android='<h3>Android · Chrome</h3><ol><li>Открой сайт в Chrome и нажми ⋮.</li><li>Выбери «Добавить на главный экран», затем «Установить» или «Создать ярлык» и подтверди.</li></ol>'
 return '<details class="install"><summary>Как добавить на экран телефона</summary>'+(navigator.userAgent.includes('Android')?android+apple:apple+android)+'<small>Открывай «Словарик» по значку на телефоне. Нужен интернет. Гостевой прогресс остаётся в этом браузере.</small></details>'
}
function banner(){
 if(localStorage.installClosed)return ''
 const help=installHelp()
 return help?'<div class="installBox">'+btn('×','hideInstall(this)','plain','aria-label="Скрыть подсказку"')+'<b>На телефоне удобнее</b><br><small>Запускай «Словарик» с иконки, как приложение.</small>'+help+'</div>':''
}
window.hideInstall=b=>{localStorage.installClosed='1';b.parentElement.remove()}

import {mastery,experience,summary} from './game.js'
let sessionCards=0,entries=[],startingKnown=0,finished=null
function beginSession(){
 sessionCards=0;entries=[];startingKnown=mastery(s.mem).known
}
function track(item,data,fresh=false,mainCard=false,game=false){
 entries.push({word:item.word,translation:item.translation,ok:data.grade!=='again',seconds:Math.min(60,Math.max(0,data.seconds)),fresh,mainCard,game})
 if(!game)sessionCards++
}
function levelPanel(){
 const m=mastery(s.mem)
 return '<section class="levelPanel"><div class="row"><h2>Ранг '+m.level+'</h2><b class="green">'+fmt(experience(s.days))+' XP</b></div><div class="row"><b>Знаю '+fmt(m.known)+' из '+fmt(m.target)+'</b><small>Учу '+fmt(Object.values(s.mem).filter(x=>!x.familiar&&stage(x)!=='known').length)+'</small></div>'+bar(m.percent)+'<small>'+(m.known===10000?'Вся колода освоена':'Ещё '+fmt(m.target-m.known)+' до ранга '+(m.level+1))+'</small><details><summary>Как растёт ранг</summary>Каждые 50 слов с интервалом повторения от 21 дня повышают ранг. Если интервал сократится, ранг может снизиться. Это прогресс в колоде. Уровень языка оценивает тест.<p>Новое слово даёт 2 XP, повтор или дополнительный ответ — 1 XP.</p></details></section>'
}

function finishSession(){
 if(!entries.length){location.hash='home';return}
 finished={...summary(entries),delta:mastery(s.mem).known-startingKnown,mode:currentMode()}
 beginSession();location.hash='summary'
}
function results(){
 if(!finished)return home()
 const r=finished,badges=[]
 if(r.count>=10)badges.push(r.count>=50?'Марафон · 50 карточек':r.count>=20?'Два десятка карточек':'Десятка карточек')
 if(r.count>=10&&r.accuracy===100)badges.push('Вспомнил все карточки')
 
 if(r.delta>0)badges.push('Закреплено слов · '+r.delta)
 const cell=(n,label)=>'<div><strong>'+n+'</strong><small>'+label+'</small></div>'
 return '<section class="hero"><small>Итоги занятия</small><h1>+'+r.xp+' XP</h1><div class="resultsGrid">'+cell(duration(r.seconds),'Время ответов')+cell(r.count,'Карточек')+cell(entries.filter(x=>x.ok).length,'Вспомнил сам')+cell(r.accuracy+'%','Самооценка')+'</div><small>По твоим оценкам «Помню» и «Легко».</small>'+badges.map(b=>'<p class="green">★ '+b+'</p>').join('')+'</section>'+go('Ещё одно занятие',r.mode,'wide cta')+go('На главную','home','wide plain')+levelPanel()
}
Object.assign(window,{finishSession})
