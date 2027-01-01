import {relicText} from './builds.mjs'
// Shared ink silhouettes keep the hand, codex and encounter cards legible at phone width.
const marks=[
 'M18 88Q35 84 34 72L48 58L32 49L40 48L52 53L88 14L100 8L95 21L58 59L63 71L62 78L52 63L39 76Q40 87 18 88ZM57 55L92 18L61 55Z M33 77Q20 72 14 82L31 78Z',
 'M12 44Q51 -6 108 38L96 55L86 52L79 64L70 61L61 84L56 84L43 60L32 61L27 50L21 54Z M59 74L27 36L57 66L46 25L60 67L66 20L63 66L92 32Z',
 'M20 68Q38 65 46 54L34 53Q48 47 54 37L45 35 61 17 76 35 67 37Q74 48 88 53L76 54Q83 66 102 68L75 69 75 86 47 86 47 70Z',
 'M61 80Q20 79 10 48Q24 51 37 57Q29 47 28 27L47 39Q51 24 61 12Q71 24 75 39L94 27Q92 49 84 57L113 48Q102 77 61 80Z M59 74Q42 66 35 40L56 66L61 24L65 66L89 40Q76 68 59 74Z',
 'M22 78L42 32 55 54 75 15 102 78Z M54 68L75 25 70 50 82 47 76 57Z',
 'M28 28L77 28 89 39 81 75 35 75 28 66Z M38 35L38 69 43 69 43 35Z M52 39H74V44H52Z M52 50H71V54H52Z',
 'M60 12L88 30 97 55 79 80 60 89 34 76 23 46 39 24Z M60 26L43 47 60 74 77 47Z',
 'M28 70Q35 54 52 51L47 33Q63 11 73 34L70 50Q89 58 95 75L83 84 28 79Z M27 38L60 14 98 38Z',
 'M26 46L57 14 94 46 87 74 60 88 34 74Z M36 46L60 79 84 46Z M43 39H75L58 23Z'
]
export function art(i){
  return `<svg class="inkart" aria-hidden="true" viewBox="0 0 120 96"><circle cx="60" cy="49" r="37" fill="none" stroke="currentColor" opacity=".38"/><circle cx="81" cy="27" r="14" fill="#da915b" opacity=".65"/><path d="M0 76L21 51 30 61 51 40 74 68 92 52 120 76V96H0" opacity=".13" fill="currentColor"/><path d="${marks[i%marks.length]}" fill-rule="evenodd" fill="currentColor"/><path d="M2 82Q32 78 64 84T118 79M13 88H84" stroke="currentColor" fill="none" opacity=".42"/></svg>`
}
// School seals share the paper frame but each has its own silhouette and ink.
const emblems={
  shelter:['#a45a1e','M59 9L62 18Q95 22 111 51Q94 44 83 53Q71 45 63 52V73Q63 88 48 84Q40 81 42 73L47 73Q47 82 55 78Q58 77 58 72V52Q44 44 35 53Q20 44 9 51Q23 23 56 18ZM29 42L53 24Q36 30 29 42M65 24Q78 33 82 45Q79 29 65 24'],
  mirror:['#246677','M61 9A39 39 0 1 1 60 9ZM60 15A33 33 0 0 0 60 81A16.5 16.5 0 0 0 60 48A16.5 16.5 0 0 1 60 15ZM60 26a5 5 0 1 0 .1 0ZM60 60a5 5 0 1 0 .1 0Z'],
  echo:['#8c3c28','M13 82L34 60L21 47L40 54L79 12L90 7L86 21L46 60L53 77L39 65L22 87ZM46 87L62 69L54 57L68 62L99 27L112 20L107 34L74 68L79 80L67 74L56 87Z'],
  scraps:['#63652d','M39 85L69 30Q68 15 79 12Q94 7 97 19Q98 27 87 30L83 23Q90 19 86 17Q78 14 76 31L46 87ZM51 33L36 30L39 23L55 29L63 26L59 36Q62 47 51 59Q37 69 20 59Q8 46 31 34ZM29 45L50 39L48 43L28 49Z'],
  ferry:['#90416a','M5 57Q52 69 115 52L101 71L28 74ZM24 54Q24 28 51 28Q78 29 78 55L69 56Q68 35 51 35Q33 36 33 55ZM80 22L86 19L104 82L99 84ZM4 80Q26 72 43 80T79 80L75 84Q54 90 35 83Z'],
  oriole:['#a13c2e','M8 15L50 37L74 32Q85 15 98 32L114 35L96 40Q94 59 68 61L30 86L43 63L14 71L42 51ZM86 31a3 3 0 1 0 .1 0ZM16 24L49 41L58 51ZM54 66L82 63L68 80Z']
}
export function face(c){
  const kind=c.type
  const motif=/(掌|拳|明王|护法)/.test(c.name)?2:/莲|梅|燕|穗|结/.test(c.name)?3:/剑|斩|刀|杖|针/.test(c.name)?0:null
  const icon=motif??({'武功':0,'人脉':7,'宝藏':6,'公共秘籍':5,'姻缘':3})[kind]??({scheme:1,seal:8,scout:1,escape:0,duel:2,open:4,late:0,pair:1,finish:2,solo:7,crowd:0,salvage:3,stay:4,purse:6})[c.key]??5
  const seal=emblems[c.key]
  const image=seal?art(0).replace(marks[0],seal[1]):art(icon)
  const num=c.text?.match(/^＋(\d+)/)?.[1]
  return `<span class="face" ${seal?'style="--hue:'+seal[0]+'"':''} data-kind="${kind}" data-source="${c.source||'江湖'}"><span class="cap">${c.temporary?'临时':c.cached?'已藏':c.protected?'已保护':c.source||'江湖'} · ${kind}<strong>${num?'+'+num:c.points+'分'}</strong></span>${image}<b>${c.name}</b><span class="rule">${c.text?.replace(/^＋\d+，?/,'')||relicText(c.name)||'收入藏品 · 终局计分'}</span>${c.price?'<em>'+c.price+' 银</em>':''}</span>`
}

// A swordsman before the setting sun. The second figure only appears for the twin encounter.
export function rival(pattern) {
  const swordsman=`<path fill="#10292b" d="M80 41L90 28L103 24L127 39L110 38L108 47L115 51Q122 51 140 66L130 65L145 79L123 71L139 99H67L84 76L60 85L68 73L49 71L70 63L80 50L92 47L90 39Z"/>
    <path fill="#ad4730" d="M90 45Q105 51 117 42Q99 58 86 49C67 39 61 60 27 48Q47 48 55 42L42 43Q65 32 90 45"/>
    <path fill="#f4dc9b" d="M87 32L101 24L127 39L100 28ZM70 70L8 21L66 71L62 78L69 74L79 81L82 79L73 71L79 64Z"/>
    <path fill="#617268" d="M113 58L129 82L110 70L124 93L107 78L103 60L87 73L96 55Z"/>`
  return `<svg class="rival" viewBox="0 0 164 104" aria-hidden="true">
    <circle cx="84" cy="48" r="44" fill="${pattern==='背水'?'#bcd6cf':'#e9bc76'}"/>
    <path fill="#486760" d="M0 85L27 53L33 58L52 31L64 44L77 40L101 67L135 29L164 69V104H0Z"/>
    <path fill="#839282" d="M10 82L50 36L44 56L54 48L34 77L36 68ZM102 84L134 32L121 66L132 58Z"/>
    ${pattern==='双煞'?'<g transform="translate(133 19) scale(-.75 .75)">'+swordsman+'</g>':''}
    ${swordsman}<path fill="#10292b" d="M0 104L33 92L45 94L88 85L164 99V104Z"/>
    <path stroke="#edcf8d" stroke-width="1.4" d="M8 87H67M32 90H53M99 95H156M116 98H146"/>
  </svg>`
}
