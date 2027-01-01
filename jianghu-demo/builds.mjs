import {schools,variants,common,commonKeys,tactics,treasures} from './content.mjs'

// Recipes and move effects are shared by the table, codex and server.
export const moves=['art','secret']
export const forms=[
 [['金钟回响','若下波仍在场，可再用一张临时舍身符','scheme'],['护法传灯','保护首张未用普通牌，离场时若没打出就收回','save']],
 [['生生不息','出剑后重新蓄气，阳式也能留气，离场清空','charge'],['流云返照','获得一张归元诀，收入库存','stockScheme']],
 [['一剑双收','额外存一层剑意，最多两层','blade'],['落梅归鞘','收回同出的非临时锦囊，下地再用','trick']],
 [['沿街化缘','若已有队友撤出，领一张人脉，否则得分金帖入库','beg'],['借花献佛','把本波第一张队友打出的江湖锦囊抄入库存，无则得双飞针','copy']],
 [['春风化雨','有搭档时你们下波各得临时追风索，无搭档时只给自己','wind'],['同舟共济','若搭档出牌，两人各保护首张普通余牌，离场未用就收回；否则自己保一张','both']],
 [['独行千里','若只有你出牌，得一张夺宝令入库，否则下波得临时孤城帖','moon'],['移花接木','若有人跟出，自己下波可用临时假退帖，否则得假退帖入库','switch']]
]
export const relics=[
 '不占牌位，出牌前私看下一波敌人和奖励。',
 '若有人撤、你留下，自动接镖。坚持通关得一张人脉，和押镖契不叠加。',
 '首次获胜时，收回本波打出的第一张非临时锦囊。没有则等下次。',
 '入场时额外获得一张临时本门第二门武功，不占带牌位。',
 '战败时收回所有未打出的非临时牌。',
 '首次无人撤出时，向公池添一件宝藏。多人带鼎也只添一件。'
]
export const relicText=name=>relics[treasures.indexOf(name)]
export const links=[
 ['护山门',0,['art'],['secret'],'新存 3 护体','guard'],
 ['阴阳相生',1,['scheme'],['art'],'将一张回风掌收入库存','stockSecret'],
 ['藏锋出鞘',2,['seal'],['art'],'收回本波破云剑；若为临时剑则补一把普通剑入库','stockArt'],
 ['八方来财',3,['scheme'],['art'],'将一张顺手牵羊收入库存','stockSeal'],
 ['灯下结缘',4,['seal'],['scheme'],'结识一位人脉','friend'],
 ['声东击西',5,['seal'],['secret'],'真撤得夺宝令入库，末波通关直接获得','withdraw'],
 ['燕子回巢',null,['salvage'],['salvage'],'回燕镖入库一张','stockDart'],
 ['风烟接力',null,['open'],['late'],'全队下波各得一张临时双飞针；末波改为自己收一张双飞针入库','relay'],
 ['破阵夺旗',null,[],['duel','stay'],'下一波无论谁撤，自己得临时本门第一武功','art'],
 ['暗度陈仓',null,[],['scout','escape'],'本波真撤时收回听风令，留下则下一波继续侦察','intel'],
 ['双燕齐飞',null,[],['pair','salvage'],'下一波再得一张临时双飞针','pair']
].map(([name,sect,previous,now,text,action])=>({name,sect,previous,now,text,action}))
export function matchLinks(previous,now,sect){
  return links.flatMap((l,i)=>(sect===undefined||l.sect===null||l.sect===sect)&&l.previous.every(k=>previous.includes(k))&&l.now.every(k=>now.includes(k))?[i]:[])
}
export function moveName(s,k){
  return ({art:schools[s].art,scheme:schools[s].scheme,secret:variants[s][0],seal:variants[s][2]})[k]
    ||common[commonKeys.indexOf(k)]?.[0]||tactics.find(t=>t[2]===k)?.[0]
}
export function recipe(l,s){
  return [l.previous,l.now].filter(a=>a.length).map(a=>a.map(k=>moveName(s,k)).join(' ＋ ')).join(' → ')
}
export function collect(p,keys){
  const effects=matchLinks(p.previous,keys,p.sect).map(i=>links[i])
  moves.forEach((key,i)=>{
    if((p.mastered&(1<<i))&&!(p.usedForms&(1<<i))&&keys.includes(key)){
      const [name,text,action]=forms[p.sect][i]
      effects.push({name:'精进 · '+name,text,action,bit:1<<i})
    }
  })
  return effects
}

// These rewards need another wave or a retreat choice.
export const needsNext=action=>['scheme','save','both','wind','art','intel','pair'].includes(action)
