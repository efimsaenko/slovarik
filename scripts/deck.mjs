import {readFileSync,writeFileSync} from 'node:fs'
const lines=f=>readFileSync('worker/'+f+'.txt','utf8').trim().split(/\r?\n/)
const fixes=Object.fromEntries(lines('anchors').filter(Boolean).map(l=>l.split('|')))
Object.assign(fixes,{bank:'банк,берег реки',money:'деньги',car:'автомобиль,машина,вагон',woman:'женщина',dog:'собака,пёс',table:'стол,таблица',pin:'булавка,прикреплять',work:'работать,работа',call:'звонить,звать,звонок',run:'бегать,бежать,бег',time:'время,раз',look:'смотреть,взгляд',leave:'уходить,оставлять',light:'свет,лёгкий,светлый',kind:'добрый,вид',mean:'значить,иметь в виду,скупой',give:'давать,дарить',take:'брать,занимать',find:'находить,обнаруживать',make:'делать,создавать',still:'всё ещё,неподвижный',too:'тоже,слишком',to:'к,в,чтобы',for:'для,за',that:'тот,что',on:'на,по',you:'ты,вы',are:'форма глагола «быть»',or:'или',out:'наружу,вне',will:'буду,будет,воля',can:'мочь,уметь,банка',may:'мочь,возможно',should:'следует,стоит',by:'у,к,посредством',said:'сказал,сказанный',even:'даже,ровный',very:'очень',as:'как,в качестве',just:'просто,только что',like:'нравиться,как,похожий',right:'правый,правильный,право',one:'один,одна,одно',us:'нас,нам',about:'о,около',get:'получать,становиться',being:'существо,бытие',home:'дом,домой,дома',well:'хорошо,колодец',so:'так,поэтому',at:'в,у,на',imagine:'представлять,воображать',go:'идти,ехать',me:'меня,мне',only:'только,единственный'})
const seed=lines('seed').map((line,i)=>{const [word,translation,example,ru]=line.split('|');return {id:i+1,word,translation,example,ru}})
let id=seed.length
const deck=lines('lexicon').map((line,i)=>{
 const [word,raw]=line.split('|')
 const original=seed.find(c=>c.word===word)
 const translation=(fixes[word]||original?.translation||raw).replace(/,\s*/g,', ')
 return {...(original||{id:++id,word}),translation,rank:i+1}
}).sort((a,b)=>a.id-b.id)
if(id!==10000||new Set(deck.map(c=>c.word)).size!==10000||deck.some((c,i)=>!c.translation||c.id!==i+1))throw Error('Invalid deck')
const packs=Array.from({length:20},(_,i)=>JSON.parse(readFileSync('worker/materials/'+String(i).padStart(2,'0')+'.json','utf8')))
for(const [i,row] of packs.flat().entries()){
 const [word,tr,ipa,en,ru,source,synonyms,hint]=row
 if(deck[i]?.word!==word||!tr||!ipa||!en||!ru||!hint||!Array.isArray(synonyms)||!new RegExp('\\b'+word+'\\b','i').test(en))throw Error('Invalid entry: '+word)
 deck[i].translation=tr
}
if(packs.some(p=>p.length!==500))throw Error('Incomplete materials')
writeFileSync('worker/deck.txt',JSON.stringify(deck))


