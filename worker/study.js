import {fsrs, createEmptyCard, Rating} from 'ts-fsrs'

const scheduler = fsrs({enable_fuzz:false})
const grades = {again:Rating.Again, good:Rating.Good, easy:Rating.Easy}
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone:'Europe/Moscow', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23'
})
export const day = date => clock.format(date).slice(0,10)
export function review(card, grade, now) {
  if (!Object.hasOwn(grades, grade)) throw new RangeError('Неизвестная оценка')
  return scheduler.next(card ?? createEmptyCard(now), now, grades[grade]).card
}

export function plan(cards, events, goal, now) {
  if (!Number.isInteger(goal) || goal<0 || goal>100) throw new RangeError('Цель от 0 до 100')
  const today = day(now)
  const answers = events.filter(e=>day(new Date(e.at))===today && !e.undone && !e.extra)
  const learned = new Set(answers.filter(e=>e.first).map(e=>e.id)).size
  const queue = cards.filter(c=>c.memory && day(new Date(c.memory.due))<=today)
    .sort((a,b)=>Date.parse(a.memory.due)-Date.parse(b.memory.due))
  const due = queue.find(c=>new Date(c.memory.due)<=now)
  const next = due ?? (learned<goal ? cards.find(c=>!c.memory) : null)
  return {learned, repeats:answers.filter(e=>!e.first).length, remaining:queue.length,
    next:next?.id??null, waitUntil:queue[0]?.memory.due??null,
    complete:answers.length>0 && learned>=goal && !queue.length}
}

export function reminderKey(now, complete, enabled) {
  return enabled && !complete && clock.format(now).endsWith('18:00') ? day(now) : null
}

const clean = v => typeof v==='string' ? v.normalize('NFC').trim().replace(/\s+/gu,' ') : ''
const key = c=>JSON.stringify([clean(c.word).toLowerCase(),clean(c.translation).toLowerCase()])
export function prepareImport(rows, existing=[]) {
  if (!Array.isArray(rows)) throw new TypeError('Ожидается массив')
  const seen = new Set(existing.map(key))
  const result={added:[],duplicates:0,drafts:[],errors:[]}
  for (const [i,row] of rows.entries()) {
    const item={word:clean(row?.word),translation:clean(row?.translation),example:clean(row?.example),ru:clean(row?.ru)}
    if (!item.word || !item.example || (row?.translation!=null && typeof row.translation!=='string')) {
      result.errors.push(i+1)
      continue
    }
    const id=key(item)
    if(seen.has(id)){result.duplicates++;continue}
    seen.add(id)
    result[item.translation?'added':'drafts'].push(item)
  }
  return result
}

