import {relicText} from './builds.mjs'
// Shared ink silhouettes keep the hand, codex and encounter cards legible at phone width.
const marks=[
 'M48 82L54 63 46 55 49 51 56 55 89 10 84 39 63 62 68 69 64 73 58 68Z M55 73L41 94 45 78Z',
 'M26 60Q60 5 98 58L68 65 59 88 54 66Z M54 61L36 48 59 57 58 36 64 56 82 39 69 60Z',
 'M20 68Q38 65 46 54L34 53Q48 47 54 37L45 35 61 17 76 35 67 37Q74 48 88 53L76 54Q83 66 102 68L75 69 75 86 47 86 47 70Z',
 'M20 73Q35 50 50 53L42 29Q60 34 61 53 67 35 85 26L76 55Q94 45 106 55 84 61 75 75 52 93 20 73Z',
 'M22 78L42 32 55 54 75 15 102 78Z M54 68L75 25 70 50 82 47 76 57Z',
 'M28 28L77 28 89 39 81 75 35 75 28 66Z M38 35L38 69 43 69 43 35Z M52 39H74V44H52Z M52 50H71V54H52Z',
 'M60 12L88 30 97 55 79 80 60 89 34 76 23 46 39 24Z M60 26L43 47 60 74 77 47Z',
 'M28 70Q35 54 52 51L47 33Q63 11 73 34L70 50Q89 58 95 75L83 84 28 79Z M27 38L60 14 98 38Z',
 'M26 46L57 14 94 46 87 74 60 88 34 74Z M36 46L60 79 84 46Z M43 39H75L58 23Z'
]
export function art(i){
  return `<svg class="inkart" aria-hidden="true" viewBox="0 0 120 96"><circle cx="60" cy="49" r="37" fill="none" stroke="currentColor" opacity=".38"/><circle cx="81" cy="27" r="14" fill="#da915b" opacity=".65"/><path d="M0 76L21 51 30 61 51 40 74 68 92 52 120 76V96H0" opacity=".13" fill="currentColor"/><path d="${marks[i%marks.length]}" fill-rule="evenodd" fill="currentColor"/><path d="M2 82Q32 78 64 84T118 79M13 88H84" stroke="currentColor" fill="none" opacity=".42"/></svg>`
}
export function face(c){
  const kind=c.type
  const icon=({'武功':0,'人脉':7,'宝藏':6,'公共秘籍':5,'姻缘':3})[kind]??({scheme:1,seal:8,open:4,late:0,pair:1,finish:2,solo:7,crowd:0,salvage:3,stay:4,purse:6})[c.key]??5
  const num=c.text?.match(/^＋(\d+)/)?.[1]
  return `<span class="face" data-kind="${kind}"><span class="cap">${c.temporary?'临时':c.protected?'已保护':c.source||'江湖'} · ${kind}<strong>${num?'+'+num:c.points+'分'}</strong></span>${art(icon)}<b>${c.name}</b><span class="rule">${c.text?.replace(/^＋\d+，?/,'')||relicText(c.name)||'收入藏品 · 终局计分'}</span>${c.price?'<em>'+c.price+' 银</em>':''}</span>`
}
