import {common,commonKeys,tacticOptions,sects,electives,baseStats} from './content.mjs'

export const growthRounds=[1,3,5]
export const defaultGrowth=p=>baseStats(p.sect,p.growth).reduce((best,x,i,all)=>
  p.growth[i]<2&&(p.growth[best]>=2||x<all[best])?i:best,0)

// The opening must leave room for a retreat. The steeper checks come after the split.
export const gates=[
  [6,7,8],[6.5,7.5,8.5],[7,8,9],[7,8.5,10],[7.5,9,11],[8,9.5,11.5],[8,10,12]
]
export const difficulty=(round,wave)=>gates[round][wave-1]
export const target=(value,n)=>Math.ceil(value*n)
export const insights=[
 ['金刚不坏','主动耗至少 3 护体出武功，胜后返 3 护体，最多 6。'],
 ['慈航','你出武功且有人平招，胜后为每位平招者保护一张余牌，你存 3 护体。'],
 ['日出','耗气出剑获胜，下波得临时回风掌。末波改为收回耗气的非临时剑。'],
 ['听潮','带气平招获胜，得 2 银并保护一张余牌。'],
 ['穿花','连续两波各单出一张且胜，收回第二张。若为临时牌，改得 2 银。'],
 ['开山','耗两层剑意打出武功获胜，收回首张非临时武功。'],
 ['通商','与人同撤，收回全部未用的非临时牌。'],
 ['接镖','有人撤而你留，自动接镖，通关得人脉。已接镖则得临时追风索。'],
 ['同归','你和搭档都出牌且胜，各收回首张非临时出牌。'],
 ['照月','你出牌、搭档平招且胜，收回自己首张非临时出牌，搭档得 2 银。'],
 ['独行','仍有同伴时仅你出牌且胜，收回首张非临时武功。'],
 ['迷阵','假退无人真撤，退还 1 银，下波得临时孤月斩。']
]
export const styleIndex=p=>2*p.sect+p.lineage
const fits=[
 ['shelter','finish','purse'],['shelter','stay','pair'],['mirror','open','purse'],['stay','mirror','scout'],
 ['salvage','echo','finish'],['echo','purse','finish'],['escape','scout','pair'],['scraps','duel','late'],
 ['pair','ferry','crowd'],['ferry','stay','salvage'],['open','escape','duel'],['oriole','stay','scout']
]
export function choices(p,deck){
  const catalog=[...electives(p.sect,p.lineage),
    ...common.map(([name,text],i)=>({name,text,key:commonKeys[i],source:'江湖',type:'锦囊'})),
    ...tacticOptions(p.sect).map(([name,text,key],i)=>({name,text,key,source:i===3?sects[p.sect]:'战术',type:'锦囊'}))]
  const order=[...catalog.slice(0,2).map(c=>c.key),...fits[styleIndex(p)]]
  const rank=c=>order.includes(c.key)?order.indexOf(c.key):100
  return catalog.filter(c=>!deck.some(x=>x.key===c.key)).sort((a,b)=>rank(a)-rank(b))
}
export function resolvePreset(stock,keys){
  const ids=[]
  for(const key of keys){
    const c=stock.find(c=>c.key===key&&!ids.includes(c.id))
    if(!c)return null
    ids.push(c.id)
  }
  return ids
}
