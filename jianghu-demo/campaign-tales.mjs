// All commentary uses revealed actions only. A facedown save has a public
// target, but its card identity must never enter the report.
export const tales={
 少林后山:{name:'金刚不倒',text:'起手曾被封，过关时已解封',test:(g,i)=>g.moves[i].wasSealed&&!g.moves[i].sealed},
 武当金顶:{name:'一力回天',text:'独力补齐全队缺口',test:(g,i)=>g.rescuer===i},
 华山栈道:{name:'孤身追寇',text:'独自留下并擒敌',test:(g,i)=>g.caught&&g.stayed.length===1&&g.stayed.includes(i)},
 洛阳镖局:{name:'结伴归镖',text:'与至少一人一起撤出',test:(g,i)=>g.stayed.length<g.players.length-1&&!g.stayed.includes(i)},
 峨眉竹海:{name:'投桃报李',text:'解封一位同伴并过关',test:(g,i)=>g.helpers?.includes(i)},
 黑木崖:{name:'一刀定局',text:'成为唯一出斩者并擒敌',test:(g,i)=>g.caught&&g.cutters.length===1&&g.cutters.includes(i)}
}
export function bounty(g,site){
  if(!g.stayed)return []
  return g.players.flatMap((_,i)=>tales[site].test(g,i)?[i]:[])
}
