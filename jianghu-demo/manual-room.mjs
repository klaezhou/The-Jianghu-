import {randomInt,randomUUID} from 'node:crypto'
import {check,act,view,addSeat,start} from './manual-game.mjs'
import {initialRing,relics} from './manual-rules.mjs'

const rooms=new Map()
function create(b){
  let code
  do{code=String(randomInt(100000,1000000))}while(rooms.has(code))
  const relic=b.relic??'买命钱'
  check(relics.includes(relic),'请从四件奇物中选一件')
  return {code,solo:b.solo===true,rev:0,step:0,phase:'lobby',players:[],tokens:[],pending:[0],eligible:[0],
    ring:[...initialRing],treasures:{},lu:['裂石'],age:18,round:0,teacher:null,history:[],last:null,
    duels:[],score:[0,0],stage:0,winner:null,champion:null,log:[],tickets:[],options:[],relic}
}
function openRoom(code){
  const g=rooms.get(code)
  check(g&&!g.solo,'找不到房间，请核对房号')
  check(g.phase==='lobby'&&g.players.length<4,'房间已满或已开局')
  return g
}
function enter(b){
  const g=b.code?openRoom(b.code):create(b)
  let name=typeof b.name==='string'?b.name.trim():''
  if(!name){
    let i=g.players.length+1
    do{name='侠客'+i++}while(g.players.some(p=>p.name===name))
  }
  check(name.length<=12&&name!=='陆遥','请换一个十二字以内的江湖名，陆遥已在路上')
  addSeat(g,name,b.school)
  const token=randomUUID()
  g.tokens.push(token)
  if(g.solo){
    addSeat(g,name==='阿禾'?'阿宁':'阿禾',b.companionSchool)
    start(g)
  }
  g.rev++
  rooms.set(g.code,g)
  return {code:g.code,token}
}
export function manualRequest(path,b){
  if(path==='/manual/table'){
    const {players}=openRoom(b.code)
    return {taken:players.map(p=>p.school),size:players.length}
  }
  if(path==='/manual/join')return enter(b)
  const g=rooms.get(b.code)
  const seat=g?.tokens.indexOf(b.token)??-1
  check(seat>=0,'席位已失效，请重新进入江湖')
  if(path==='/manual/act'){
    act(g,g.solo?g.pending[0]:seat,b)
    g.rev++
  }
  return view(g,g.solo?g.pending[0]:seat)
}
