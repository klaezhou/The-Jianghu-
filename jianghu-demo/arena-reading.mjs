import {marks,cards} from './arena.mjs'
import {frees,fills} from './arena-styles.mjs'
import {styles} from './arena-content.mjs'

// A tell is derived entirely from revealed information. A facedown discard
// never tells the table whether a particular card is still in a hand.
export function readSeat(v,i){
  const {school,token,qi,shadow,trap,traits}=v.players[i],m=v.moves[i]
  if(!m)return styles[school][2]
  const first=traits.includes('path0'),second=traits.includes('path1')
  if(v.phase==='answer'){
    if(school==='华山'&&shadow&&m.sealed)return first?'有快剑，留招仍可燕返':'解封原剑才能燕返独追'
    if(school==='武当'&&qi)return m.id==='qi'?'有气，可镜接掌或留剑':'有气，回风掌已出'
    if(school==='少林'&&m.wasSealed)return '曾被封，留反震可独追'
    if(school==='峨眉'&&v.moves.some(x=>x.sealed&&x.seat!==i))return '有同伴被封，可牵绫救人'
    if(school==='丐帮')return '同救一处，拾遗有奖'
    if(school==='日月'&&m.id==='decoy'&&m.sealed)return '诱敌帖被封，移形可自救'
    return styles[school][2]
  }
  if(trap)return '伏刃已埋，出斩自带拦路'
  if(traits.includes('master')&&school==='丐帮')return '若留绝学，可补无人出的一斩'
  if(traits.includes('master')&&school==='日月')return '若留绝学，可等同伴全撤'
  if(school==='日月'&&first)return '孤锋，单独留下可追斩'
  if(!token)return '变招已用'
  if(school==='华山'&&(shadow&&(!m.sealed||first)||second&&m.id==='heavy'&&!m.sealed))return '燕返可能独追'
  if(school==='武当'&&qi)return '有气，两仪剑可能独追'
  if(school==='少林'&&m.wasSealed)return '曾被封，反震可能独追'
  if(school==='峨眉'&&m.id==='twin'&&!m.sealed)return '双剑生效，回音可能独追'
  if(school==='丐帮')return '有人撤，天罗网可拦斩'
  if(school==='日月'&&m.id==='moon'&&!m.sealed)return '孤月生效，伏刃可能独追'
  return v.block?'全队已拦路':'普通追斩需要拦路'
}

export function previewAnswer(v,m){
  if(v.phase!=='answer'||!m)return ''
  const freed=x=>x.sealed&&frees(m,x.seat,v.me)
  const missing=v.missing.filter(k=>!fills(m,k)&&!v.moves.some(x=>x.slot===k&&freed(x)))
  const cost=m.id==='hold'?'留招':m.keep?'保留变招':'耗变招'
  const risk=missing.length?'还缺'+missing.map(k=>marks[k]).join('、'):'独力补齐可得 1 声望'
  const sealed=v.moves.filter(x=>x.sealed&&!freed(x)&&fills(m,x.slot))
  return cost+' · '+risk+(sealed.length?' · '+sealed.map(x=>x.name).join('、')+'仍被封':'')
}

// A multi-target card must explain the effect it has in this position.
// In particular, 重剑 changes both the available slots and the cost.
export function actionText(key,moves){
  if(moves.length===1)return moves[0].tip
  if(moves.length&&moves.every(m=>m.id.startsWith('heavy:')))
    return '重剑 · 可补'+moves.map(m=>marks[m.fill]).join('或')+'，保留变招。'
  if(moves.length&&moves.every(m=>m.parent&&m.fill))
    return '接招 · 可补'+moves.map(m=>marks[m.fill]).join('或')+'。选目标后可预览代价。'
  if(moves.length&&moves.every(m=>m.free!=null&&m.fill)&&key==='switch')
    return '解封自己的诱敌帖，再补一处。单出得 2 银，接伏刃放弃银奖。'
  return cards[key][1]
}
