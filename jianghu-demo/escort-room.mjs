import {schools,handIds} from './escort-cards.mjs'
import {randomUUID,randomInt} from 'node:crypto'
import {settle,stakes,moves,companion} from './escort.mjs'

const rooms=new Map()
const check=(condition,msg)=>{if(!condition)throw Error(msg)}
const phase=r=>r.seats.length<r.size?'lobby':r.history.length===stakes.length?'end':'play'
function publicSeats(r){
  return r.seats.map(({name,style,school,total,last,spent,resolved})=>({name,style,school,total,last,spent,resolved}))
}
function deal(r){
  r.choices=r.seats.map(()=>null)
  if(!r.solo||phase(r)!=='play')return
  const table=publicSeats(r)
  for(let i=1;i<r.size;i++)r.choices[i]=companion(table,i,r.history.length,undefined,r.combo)
}
function start(r){
  r.match++
  r.history=[]
  for(const p of r.seats){p.total=0;p.last=null;p.resolved=null;p.spent=false}
  deal(r)
}
function enter(b){
  let r=rooms.get(b.code)
  if(b.code){
    check(r&&!r.solo,'没有这张镖桌，请核对房号')
    check(phase(r)==='lobby','这张镖桌已经坐满')
  }else{
    check([2,3,4].includes(b.size),'请选 2～4 人')
    let code
    do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
    r={code,size:b.size,schools:b.combo===true&&!!b.school,combo:b.combo===true,solo:b.solo===true,seats:[],match:0,history:[],choices:[],rev:0}
  }
  let name=typeof b.name==='string'?b.name.trim():''
  if(!name){
    let n=r.seats.length+1
    do{name='侠客'+n++}while(r.seats.some(p=>p.name===name))
  }
  check(name.length<=12,'江湖名最多十二字')
  check(!r.seats.some(p=>p.name===name),'同桌已有人用这个名字')
  const available=schools.filter(s=>!r.seats.some(p=>p.school===s))
  const school=r.schools?b.school||available[0]:null
  check(!r.schools||available.includes(school),'门派无效或已有同门入座，请改选其他门派')
  const token=randomUUID()
  r.seats.push({name,token,school,total:0,last:null})
  if(r.solo){
    const names=['沈青竹','燕九','叶秋棠','谢长风'].filter(x=>x!==name)
    const styles=['敢抢','稳守','善截']
    const others=available.filter(s=>s!==school)
    while(r.seats.length<r.size){
      r.seats.push({school:r.schools?others.splice(randomInt(others.length),1)[0]:null,name:names.splice(randomInt(names.length),1)[0],style:styles.splice(randomInt(styles.length),1)[0]})
    }
  }
  if(r.seats.length===r.size)start(r)
  r.rev++
  rooms.set(r.code,r)
  return {code:r.code,token}
}
function act(r,i,b){
  check(phase(r)!=='lobby','还在等人入座')
  check(b.match===r.match&&b.round===r.history.length,'这一趟已经结束')
  check(!r.choices[i],'你已经锁定')
  if(phase(r)==='end'){
    check(b.id==='again','三趟已经结束')
    r.choices[i]='again'
    if(r.solo||r.choices.every(Boolean))start(r)
    return
  }
  check(handIds(r.seats[i],r.combo).includes(b.id),b.id==='rob'?'上趟抢过，这趟不能抢':'请选择自己的可用手牌')
  r.choices[i]=b.id
  if(!r.choices.every(Boolean))return
  const amount=stakes[r.history.length]
  const result=settle(r.choices,amount)
  r.history.push({amount,played:r.choices,...result})
  for(const [seat,p] of r.seats.entries()){
    p.total+=result.awards[seat]
    p.last=r.choices[seat]
    p.resolved=result.resolved[seat]
    if(!moves.includes(p.last))p.spent=true
  }
  deal(r)
}
export function escortRequest(path,b){
  if(path==='/escort/join')return enter(b)
  const r=rooms.get(b.code)
  if(path==='/escort/table'){
    check(r&&!r.solo&&phase(r)==='lobby','房间已满或不存在，请核对房号')
    return {schools:r.schools,combo:r.combo,taken:r.seats.map(p=>p.school)}
  }
  const i=r?.seats.findIndex(p=>p.token&&p.token===b.token)??-1
  check(i>=0,'席位已失效，请重新入座')
  if(path==='/escort/act'){act(r,i,b);r.rev++}
  const players=publicSeats(r).map((p,j)=>({...p,ready:!!r.choices[j]}))
  const high=Math.max(...players.map(p=>p.total))
  const winners=phase(r)==='end'?players.flatMap((p,j)=>p.total===high?[j]:[]):[]
  return {code:r.code,size:r.size,schools:r.schools,combo:r.combo,solo:r.solo,rev:r.rev,match:r.match,phase:phase(r),
    round:r.history.length,history:r.history,players,me:i,choice:r.choices[i]??null,winners,stakes}
}
