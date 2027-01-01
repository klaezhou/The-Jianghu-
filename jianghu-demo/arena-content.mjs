export const schools=['华山','武当','少林','峨眉','丐帮','日月']
export const master=s=>'master'+schools.indexOf(s)
export const foes={
  judge:{name:'铁面判官',move:'架剑',rule:'封住第一张击中牌。',extra:'四人时再封首张破甲。',hint:'有人用第二剑补位，原来那把剑依然被封。'},
  mirror:{name:'镜花使',move:'照影',rule:'相同位置的起手全部被封。若无人重复，封首张破甲。',extra:'',hint:'留意同伴惯用的起手，避开重叠。解封与补位可以同时做。'},
  kite:{name:'赤羽盗',move:'惊羽',rule:'封首张破甲。追击时若有两人以上出斩，敌人逃脱。',extra:'四人时再封首张护人。',hint:'独追绝招也算一斩。终场秘籍在追赏里，别挤在一处抢刀。'}
}
export const order=['judge','mirror','kite']
export function rewards(foe){
  const book={name:'公共秘籍',points:5},friend={name:'人脉',points:3}
  return foe==='kite'?[friend,book]:[book,friend]
}
export const styles={
 华山:['飞燕剑','燕返','押同伴解封，借撞招拦路'],
 武当:['归元诀','太极镜','蓄气拆两招，或藏剑独追'],
 少林:['伏魔杖','金钟反震','主动吃封，震开追击路线'],
 峨眉:['双剑式','牵云绫','解围接回音，一手救两处'],
 丐帮:['打狗棒','拾遗手','盯住撞招，撒网捡漏'],
 日月:['孤月刀','移形换影','押无人出手，暗设伏刀']
}
export const paths={
 华山:[['快剑','有剑影并留招，即使飞燕剑仍被封，燕返也可独追。'],['重剑','断岳剑起手后，剑穗可免费补一处。断岳剑生效且留招时，燕返可独追。']],
 武当:[['纯阳','耗气用两仪剑补击中时，同时替全队拦路。'],['归藏','太极镜单出保留变招，若仍有气，可用两仪剑独追。']],
 少林:[['金刚','单出金钟反震时，顺带补另一处缺口，按破甲、击中、护人依次找。'],['渡厄','莲花印救同伴时保留变招，并为自己和对方各赚 1 银。']],
 峨眉:[['双剑','双剑式起手后，单出回音补位时也为全队拦路。'],['守望','牵云绫单独解救同伴时，也解除自己的封招。']],
 丐帮:[['游商','与人同撤且仍有人追时，另得 1 声望。双人同撤也生效。'],['拾遗','拾遗手与同伴补在同一处时返还变招，可留网追击。']],
 日月:[['孤锋','若只有你留下，普通追斩自带拦路。'],['设局','移形换影接伏刃，无论有无同伴变招，都为自己布下暗拦。']]
}
export const tricks={
  mist:['遁影烟','应变 · 解开自己的封招，保留变招。'],
  needles:['双飞针','应变 · 解封一位同伴，同时解除自己的封招。'],
  hook:['追魂索','去留 · 出斩。若只有自己留下，自动补拦路。无需变招。'],
  banner:['聚义旗','去留 · 拦路。若无人撤出，自己再出一斩。无需变招。']
}
export const relics={
 白玉令:'本轮首次独力救场，多得 2 银。',
 龙纹印:'本轮首次有同伴撤出、自己追击成功，多得 1 声望。',
 沉香匣:'首战用掉的锦囊，次战仍可用一次。',
 玄铁剑:'本轮首次单独留下时，普通追斩自带拦路。',
 金丝软甲:'本轮首次应变失手，全队落空时自己得 2 银。',
 青铜鼎:'本轮首次与人同撤，额外得 1 声望。'
}
export const extraCards={
  ...tricks,
  bell:['金钟罩','破甲。被封可反震，再接莲花印架住退路。','break'],
  staff:['伏魔杖','击中。起手被封时可反震，留招也能独追。','hit'],
  reflect:['金钟反震','解开自己的封招，得 2 银。接莲花印改为全队拦路。'],
  lotus:['莲花印','解封同伴。接反震则放弃银奖，改为全队拦路。'],
  twin:['双剑式','击中。若本招生效，留招可用回音独追。','hit'],
  lamp:['莲灯','破甲。牵云绫救人时，可接回音补另一处。','break'],
  ribbon:['牵云绫','解封同伴。单出双方各得 1 银，可接回音换补位。'],
  echo:['回音','有人起手生效时可补任意缺口。接绫可另补一处。'],
  stick:['打狗棒','击中。留下渔网，可等别人撤出后独追。','hit'],
  bowl:['讨酒钵','破甲。若与别人起手同位，得 1 银。','break'],
  scavenge:['拾遗手','补任意缺口。同伴也救该处，得 2 银。接网换拦路。'],
  net:['天罗网','接拾遗，撞招就拦路。留招追击时若有人撤可独追。'],
  moon:['孤月刀','击中。此招生效且留招时，可用伏刃独追。','hit'],
  decoy:['诱敌帖','破甲。若被封，移形换影可补位并解开自己。','break'],
  switch:['移形换影','补一处并解封自己的诱敌帖。单出得 2 银，接伏刃则放弃银奖。'],
  ambush:['伏刃','接移形，若只有你变招，之后你出追斩自带拦路。'],
  master0:['独孤九式','应变时解封自己的一剑，并补另一处缺口。'],
  master1:['乾坤挪移','耗一气解封任意一招，不消耗变招。'],
  master2:['万佛朝宗','解开全场所有被封的起手，不补空位。'],
  master3:['星月同辉','应变时同时补破甲与击中，不解除任何封招。'],
  master4:['天下无狗','去留时出此牌拦路。若无人出斩，则自动补斩。无需变招。'],
  master5:['暗度陈仓','追击时出此牌。若只有你留下则独追，否则只拦路。无需变招。']
}
export const newKits={
 少林:['staff','bell','reflect','lotus'],峨眉:['twin','lamp','ribbon','echo'],
 丐帮:['stick','bowl','scavenge','net'],日月:['moon','decoy','switch','ambush']
}
export function upgrades(school,round,learned){
  if(round>=3)return []
  const opts=paths[school].map(([name,text],i)=>({id:'path'+i,name,text})).filter(x=>!learned.includes(x.id))
  if(round===2){
    const [name,text]=extraCards[master(school)]
    opts.push({id:'master',name,text})
  }
  return opts
}
export function sealTargets(foe,moves,lead,reverse=false){
  const line=moves.slice(lead).concat(moves.slice(0,lead))
  if(reverse)line.reverse()
  if(foe==='mirror'){
    const same=line.filter(m=>line.some(n=>n!==m&&n.slot===m.slot))
    return same.length?same:line.filter(m=>m.slot==='break').slice(0,1)
  }
  const slots=foe==='kite'?['break','guard']:['hit','break']
  return slots.slice(0,line.length===4?2:1).map(s=>line.find(m=>m.slot===s)).filter(Boolean)
}
