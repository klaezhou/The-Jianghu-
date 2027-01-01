import {basePower,sects} from './content.mjs'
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

// Each panorama has a distant landmark, a midground wash and a foreground subject.
// All SVG paint is local, so a hand and its enlarged copy need no shared IDs.
const palettes=[
  ['#79411d','#f3c06c','#c85a22','#40251f'],
  ['#185269','#9cd9d6','#287589','#102d43'],
  ['#383b69','#c5c9eb','#6564ae','#242345'],
  ['#39502a','#c3cb84','#6a873e','#1c3424'],
  ['#843854','#ffcccd','#b55478','#44203c'],
  ['#802d27','#ea8673','#bd372c','#301b2b'],
  ['#19534b','#9ecab7','#467c67','#143338'],
  ['#554673','#c2b2de','#76518a','#2b2048'],
  ['#78511b','#ecd092','#b6842d','#40281b']
]
const landmarks=[
  // Bell tower with upturned eaves
  'M0 91L24 78V61H14L8 56Q33 57 41 44H29L23 39Q40 42 48 28H41L34 25Q51 25 55 6Q58 22 75 25L68 28H62Q66 40 85 39L79 44H69Q79 56 98 56L92 61H85V81L100 89ZM37 61V76H43V61ZM53 61V76H59V61ZM68 61V76H74V61Z',
  // A cliffside gate, crane and distant needles
  'M0 92V37L11 27L22 44L32 37L39 8L51 31L56 28L62 64L74 42L82 84L106 99ZM140 90L153 51L156 56L164 23L169 35L178 12L182 29L189 25L200 5V100ZM78 13Q91 13 97 19Q102 11 117 10Q101 16 98 25Q89 16 78 13Z',
  // Split granite pinnacles
  'M0 6L18 30L22 22L30 51L40 48L53 16L56 26L66 6L77 53L85 70L90 48L103 82L129 88L141 48L146 54L165 9L177 33L179 21L192 37L200 18V106H0ZM21 69L6 23L34 72ZM40 69L65 17L55 52L62 47ZM147 78L164 20L161 59L174 44Z',
  // Roofs, ferry and a high arch over the water
  'M0 68V52H11L3 46Q24 47 35 32Q42 44 64 46L58 51H50V68H69Q84 41 108 44Q135 43 153 68H200V79H0ZM76 75H145Q111 24 76 75ZM22 52V64H29V52ZM34 52V64H41V52ZM5 84L78 82L53 86ZM130 89H198L182 92Z',
  // Bamboo
  'M4 112L19 -4L26 -4L11 112ZM25 112L39 0H43L31 112ZM179 113L163 0H170L186 113ZM196 109L183 0H187L200 89V109ZM22 19Q42 10 71 8L49 16L67 28L47 22L48 37L37 21ZM14 54Q47 41 59 51L35 51L47 66L24 54ZM173 40Q137 24 133 10L154 28L152 11L163 29L193 17ZM169 66Q141 58 125 74L150 65L142 79ZM32 85Q60 73 75 80L54 81L61 90Z',
  // Broken rope bridge over a ravine
  'M0 0L18 35L32 29L41 53L52 52L61 109H0ZM200 0L186 25L175 15L164 46L149 33L143 61L132 109H200ZM43 54Q94 96 152 53L147 61Q94 102 45 58ZM37 57V30H41V57ZM148 60V23H152V60ZM40 34Q99 79 151 28V31Q99 82 40 37Z'
]
const path=(d,fill,opacity=1)=>`<path fill="${fill}" fill-rule="evenodd" opacity="${opacity}" d="${d}"/>`
const stroke=(d,color,width=1)=>`<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`
const disc=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const paper='#fff0c3'
const poses=[
  // Open palm
  'M80 85L92 59L80 45L77 57L47 74L58 53L48 54L75 31L92 30L91 23Q87 10 99 9Q110 10 108 23L104 30L119 37L137 33L145 18L150 19L149 32L156 29L150 42L119 56L107 50L124 68L139 76L122 74L137 94L122 93L100 67L91 96L65 99Z',
  // Leaping swordswoman
  'M42 92L72 67L67 64L87 51L81 42L58 46L26 35L64 36L86 26L101 30L106 25Q100 14 111 10L120 11L126 7L125 14L119 17L116 26L112 29L126 37L144 33L147 39L121 49L111 44L104 54L113 62L151 79L170 80L158 87L109 77L88 71L67 87Z',
  // Low staff sweep
  'M39 82L63 68L83 50L67 45L59 29L68 30L80 37L96 34L100 28L94 22L94 15L100 11L110 13L114 20L110 29L125 40L144 48L143 55L115 52L111 48L103 59L127 63L144 92L132 96L116 77L94 76L79 91L47 95Z',
  // Whirling robe
  'M102 32L97 22L98 15L103 11L110 11L114 6L115 13L119 15L116 26L111 31L125 37L136 27L143 29L137 46L121 53L109 47L114 60L131 68L120 70L155 89L132 85L144 95L92 86L67 95L83 81L46 86L71 73L94 54L92 43L74 58L50 60L38 50L64 49L83 34Z'
]
const folds=['M77 32L94 37L107 57L92 45L94 51Z M98 64L80 88L91 63Z','M79 36L102 33L90 44L98 52ZM91 60L132 77L96 71Z','M80 39L99 41L108 51L93 45L86 56ZM93 63L120 70L101 70L82 79Z','M83 39L100 32L96 47ZM100 57L124 79L104 72L112 83L91 72L67 83Z']
const weapons=[
  'M127 35L137 28L141 35L185 16L196 16L188 23L145 40L145 49L138 42L127 45Z',
  'M40 87L159 13L162 17L42 91Z',
  'M125 33Q150 47 184 8Q177 36 147 43L146 50L139 43L123 40Z',
  'M127 36Q159 30 171 40L148 42Q137 41 127 36Z'
]
function warrior(ink,accent,pose,weapon,mirror) {
  const flourish=[
    'M50 81Q78 103 139 81Q198 51 148 7Q191 53 129 79Q83 95 50 81Z',
    'M11 75Q77 20 179 30Q78 8 11 75Z',
    'M24 80Q116 102 174 41Q144 95 24 80Z',
    'M60 7Q142 -4 169 56Q142 7 60 7Z'
  ][pose]
  const inMotion=path(poses[pose],ink)+path(folds[pose],paper,.54)+
    path('M104 27Q84 30 70 18Q55 5 39 20L48 17Q36 28 19 22Q38 33 60 21Q74 17 83 28L67 27Q84 36 109 31Z',accent)+
    (weapon===null?'':path(weapons[weapon],ink)+path(weapons[weapon],paper,.72))+
    path(flourish,paper,.86)+stroke('M36 79Q68 105 153 93M19 86L65 89M130 98L183 95',paper,1.6)
  return mirror?'<g transform="translate(200 0) scale(-1 1)">'+inMotion+'</g>':inMotion
}

// Motifs in the same 120 × 96 coordinates as the school seals.
const icons={
  bell:'M46 80L22 79V71L28 67L33 41Q36 23 52 21Q51 8 60 8Q69 8 68 21Q85 24 87 41L92 67L98 71V79H72Q61 95 46 80ZM34 62H87L86 58H34ZM48 34V51H53V34ZM67 34V51H72V34ZM28 71V74H92V71Z',
  lamp:'M57 16V3H63V16Q98 18 101 47Q97 70 74 76H68L67 82H53L52 76Q22 72 20 47Q25 19 57 16ZM45 27Q21 48 45 66Q31 46 45 27ZM59 24Q39 47 58 67Q78 55 65 40L60 47Q57 32 59 24ZM76 26Q100 45 76 66Q89 46 76 26ZM57 84H64L70 95H51Z',
  fire:'M61 5Q88 21 79 40L94 30Q110 73 62 88Q9 79 27 36L39 49Q34 29 55 19L52 34Q65 24 61 5ZM59 82Q78 72 68 53L63 65L54 41Q50 58 44 61Q41 75 59 82Z',
  turtle:'M38 33Q57 14 82 34Q92 41 94 51Q104 36 113 46Q119 58 94 60L84 64L94 77L73 72L68 66L47 67L30 78L27 74L34 63L10 58L24 52ZM47 45L58 31L72 44L68 54H49ZM29 55L43 41L39 53ZM73 55L77 43L89 55Z',
  stone:'M6 69L34 43L108 53L89 81ZM19 68L85 76L98 60L81 71ZM14 35L87 38L95 27L96 37L111 36L110 45L96 43L93 51L87 43L24 40ZM55 23L62 7L64 24L79 16L66 31L49 27L36 16Z',
  purse:'M27 71Q14 58 47 32L36 10L57 17L77 9L72 30Q113 58 89 77Q57 95 27 71ZM44 32L74 29L70 36L43 38ZM50 48L69 46L73 67L52 68ZM28 58L50 57L50 60L29 61ZM67 54H93V58H68Z',
  cloak:'M38 12L57 23L79 12L109 56L90 65L79 47L89 85L29 83L38 48L28 67L11 55ZM41 21L58 56L76 20L58 42ZM38 60H80V66H38ZM46 68L42 80H57V68Z',
  flag:'M32 88L43 8L49 9L48 15Q71 2 104 25L88 31L97 51Q72 37 43 53L38 89ZM55 20L55 42L81 30Z',
  scroll:'M32 12H82Q100 13 89 27V76H40Q18 78 25 65V18ZM36 22V64H81V22ZM43 29H67V35H43ZM43 40H73V44H43ZM43 50H64V55H43ZM32 69H82V72H32Z',
  needle:'M18 83L70 15L81 9L79 19ZM41 86L92 22L104 16L101 28ZM21 20L46 34L36 37ZM83 58L105 51L95 63Z',
  whip:'M28 83L47 62L36 60L49 55L70 30L76 33L55 60L53 73L48 66L32 87ZM68 26Q82 -3 98 16Q106 34 79 28Q105 48 91 79L83 55Q81 80 69 86Q83 59 72 31ZM76 20Q94 12 90 22Z',
  case:'M15 67L85 11L104 30L37 88ZM27 64L38 76L88 33L79 23ZM47 43L56 36L74 56L67 62Z',
  dart:'M16 74L34 44L14 33L47 37L86 6L76 38L109 47L76 54L63 89L51 62ZM53 42L60 35L69 44L60 53Z',
  bow:'M19 76Q4 31 62 20L78 23L100 8L95 24L84 29Q108 42 97 81L88 74Q98 43 75 38L46 77L33 70L61 34Q14 41 19 76ZM24 73L51 74L87 70L83 75L44 80Z',
  smoke:'M47 89L32 60L66 52L79 79ZM40 65L64 60L67 66L43 71ZM55 49Q38 37 62 31Q33 36 35 17Q53 31 67 19Q92 1 104 24Q83 16 77 29Q62 35 72 47Z',
  boat:emblems.ferry[1],bird:emblems.oriole[1],yin:emblems.mirror[1],swords:emblems.echo[1],
  book:marks[5],lotus:marks[3],tower:marks[2],fan:marks[1],seal:marks[8],gem:marks[6]
}
const lineageArt=[
  [2,1],'bell',[0,null],'lamp',
  [1,0],'fire',[3,null],'turtle',
  [1,0],'bird',[2,0],'stone',
  [2,1],'book',[3,1],'purse',
  'swords','lotus','whip','lamp',
  [1,2],'cloak',[3,2],'tower'
]
const mainArt=[[0,null],[1,0],[3,0],[2,1],[1,0],[3,2]]
const otherArt=[[2,null],[0,null],'lotus',[0,null],'swords',[1,2]]
const schemes=['scroll','yin','whip','book','lotus','seal']
const seals=['tower','yin','case','purse','lamp','scroll']
const tools={open:'smoke',late:'whip',pair:'needle',finish:'seal',solo:'cloak',crowd:'bow',salvage:'dart',stay:'flag',purse:'scroll',scout:'fan',escape:'case',duel:'tower'}
function illustration(c,school){
  const line=/^line(\d+)$/.exec(c.key)
  if(line)return lineageArt[Number(line[1])]
  if(emblems[c.key])return c.key
  const themed={art:mainArt,secret:otherArt,scheme:schemes,seal:seals}[c.key]
  return themed?.[school]??tools[c.key]??({'公共秘籍':'book','姻缘':'lotus','人脉':[3,null],'宝藏':'gem'})[c.type]??'scroll'
}
function scenery(c,school,palette){
  const [,sky,accent,ink]=palette
  const motif=illustration(c,school)
  const seed=Array.from(c.name).reduce((n,v)=>n+v.codePointAt(0),0)
  const sunX=[58,85,122,144][seed%4]
  const scene=landmarks[school]??landmarks[seed%6]
  const subject=Array.isArray(motif)?warrior(ink,accent,...motif,[2,3,5].includes(school)!==['secret','line14','line22'].includes(c.key)):
    `<g transform="translate(40 4)">${disc(60,48,42,paper)}${disc(60,48,39,accent)}${disc(60,48,37,paper)}
      ${path(emblems[motif]?.[1]??icons[motif],ink)}</g>`
  return `<svg class="scroll-art" viewBox="0 0 200 108" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect width="200" height="108" fill="${sky}"/>${disc(sunX,40,33,paper)}
    ${path('M0 38L18 30L44 41L68 32L76 39L112 23L131 44L163 26L200 38V108H0Z',accent,.32)}
    ${path(scene,ink,.55)}${path('M0 52L37 72L27 74L58 87L92 83L137 88L163 69L179 73L200 53V108H0Z',ink,.6)}
    ${path('M0 49L82 53L20 54L44 57L0 56ZM200 60L121 67L185 66L168 70L200 68Z',paper,.7)}
    ${stroke('M5 21H29L38 18H78M176 42H200M6 85H68M156 87H196',paper)}
    ${subject}${path('M0 83L15 92L37 91L21 95L64 101L46 103L127 102L172 95L161 94L200 87V108H0Z',ink)}
    ${stroke('M5 100H26M130 104L176 100M165 102H190',paper)}
  </svg>`
}
function ruleText(c) {
  const text=c.text?.replace(/^[＋+]\d+[，,、。]?/,'')||relicText(c.name)||'收入藏品 · 终局计分'
  return text.replace(/[＋+−-]?\d+(?:[～~]\d+)?/g,'<strong>$&</strong>')
}
export function face(c){
  const source=c.source||sects[c.sect]||'江湖'
  const school=sects.indexOf(source)
  const palette=palettes[school<0?(source==='战术'?7:c.points!=null?8:6):school]
  const power=basePower(c)
  const value=c.points!=null?['终局积分',c.points]:power!=null?['基础出力',power]:null
  const flags=[c.temporary?'临时':c.core?'本命':c.bound?'常备':c.id&&c.key?'散牌':'',c.cached&&'已藏',c.protected&&'已保护'].filter(Boolean)
  const label=c.lineName||(emblems[c.key]?'本门奇招':'')
  return `<span class="face" data-kind="${c.type}" data-source="${source}" style="--hue:${palette[0]};--wash:${palette[1]};--shade:${palette[3]}">
    <span class="cap"><span>${source}</span><span>${c.type}</span></span>
    <span class="painting">${scenery(c,school,palette)}${flags.length?`<span class="flags">${flags.join(' · ')}</span>`:''}</span>
    <b>${c.name}</b>
    ${value?`<span class="card-value">${value[0]} <strong>${value[1]}</strong>${label?`<span>${label}</span>`:''}</span>`:''}
    <span class="live-power" hidden></span>
    <span class="rule">${ruleText(c)}</span>
    ${c.price!=null?`<em>售价 ${c.price} 银</em>`:''}
  </span>`
}
