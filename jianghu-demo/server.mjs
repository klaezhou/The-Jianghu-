import {manualRequest} from './manual-room.mjs'
import {escortRequest} from './escort-room.mjs'
import {arenaRequest} from './arena-room.mjs'
import {advanceTable} from './tempo.mjs'
import {startSolo} from './solo.mjs'
import http from 'node:http'
import {networkInterfaces} from 'node:os'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import {randomInt} from 'node:crypto'
import {create,join,act,view} from './game.mjs'

const rooms=new Map()
const manualFiles=new Map([
  ['/manual',['manual.html','text/html']],
  ['/manual.css',['manual.css','text/css']],
  ['/manual-brush.ttf',['manual-brush.ttf','font/ttf']],
  ...['hero','scenes'].map(name=>['/manual-'+name+'.jpg',['manual-'+name+'.jpg','image/jpeg']]),
  ...['ui','view','audio'].map(name=>['/manual-'+name+'.mjs',['manual-'+name+'.mjs','text/javascript']])
])
const files=new Map([
  ['/escort',['escort.html','text/html']],
  ['/escort.css',['escort.css','text/css']],
  ['/escort-picker.mjs',['escort-picker.mjs','text/javascript']],
  ['/escort-ui.mjs',['escort-ui.mjs','text/javascript']],
  ['/escort-cards.mjs',['escort-cards.mjs','text/javascript']],
  ['/campaign',['arena.html','text/html']],
  ['/campaign.css',['campaign.css','text/css']],
  ['/arena',['arena.html','text/html']],
  ['/arena.css',['arena.css','text/css']],
  ...['arena','arena-art','arena-ui','arena-content','arena-styles','arena-reading','arena-review','campaign-ui'].map(name=>['/'+name+'.mjs',[name+'.mjs','text/javascript']]),
  ['/',['index.html','text/html']],
  ['/practice.mjs',['practice.mjs','text/javascript']],
  ['/art.mjs',['art.mjs','text/javascript']],
  ['/guide.mjs',['guide.mjs','text/javascript']],
  ['/build-ui.mjs',['build-ui.mjs','text/javascript']],
  ['/builds.mjs',['builds.mjs','text/javascript']],
  ['/decision.mjs',['decision.mjs','text/javascript']],
  ['/progression.mjs',['progression.mjs','text/javascript']],
  ['/lineage-ui.mjs',['lineage-ui.mjs','text/javascript']],
  ['/lineage.css',['lineage.css','text/css']],
  ['/player-sheet.mjs',['player-sheet.mjs','text/javascript']],
  ['/player-sheet.css',['player-sheet.css','text/css']],
  ['/app.mjs',['app.mjs','text/javascript']],
  ['/content.mjs',['content.mjs','text/javascript']],
  ['/style.css',['style.css','text/css']]
])
for(const [path,[name,type]] of files) {
  files.set(path,[readFileSync(new URL(name,import.meta.url)),type])
}
function send(res,data,status=200,type='application/json') {
  res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
  res.end(Buffer.isBuffer(data)?data:JSON.stringify(data))
}
async function input(req) {
  if(req.headers['content-type']!=='application/json') throw Error('需要 JSON 请求')
  let raw=''
  req.setEncoding('utf8')
  for await(const data of req) {
    raw+=data
    if(raw.length>8192) throw Error('请求太长')
  }
  const body=JSON.parse(raw)
  if(!body || typeof body!=='object') throw Error('请求内容无效')
  return body
}
function newRoom() {
  let code
  do { code=String(randomInt(100000,1000000)) } while(rooms.has(code))
  return create(code)
}
function inviteOrigin(req) {
  const host=req.headers.host?.split(':')[0]
  if(!['localhost','127.0.0.1'].includes(host)) return null
  const networks=networkInterfaces()
  const addresses=networks.en0 || Object.values(networks).flat()
  const lan=addresses.find(i=>i.family==='IPv4' && !i.internal)
  return lan ? 'http://'+lan.address+':'+req.socket.localPort : null
}
async function handle(req,res) {
  const path=req.url.split('?')[0]
  if(req.method==='GET'&&manualFiles.has(path)){
    const [name,type]=manualFiles.get(path)
    return send(res,readFileSync(new URL(name,import.meta.url)),200,type)
  }
  if(req.method==='POST'&&['/manual/table','/manual/join','/manual/act','/manual/state'].includes(path)){
    return send(res,{...manualRequest(path,await input(req)),inviteOrigin:inviteOrigin(req)})
  }
  if(req.method==='GET' && files.has(path)) {
    const [data,type]=files.get(path)
    return send(res,data,200,type)
  }
  if(req.method==='POST'&&['/escort/table','/escort/join','/escort/act','/escort/state'].includes(path)){
    return send(res,{...escortRequest(path,await input(req)),inviteOrigin:inviteOrigin(req)})
  }
  if(req.method==='POST'&&['/arena/join','/arena/act','/arena/state'].includes(path)){
    const result=arenaRequest(path,await input(req))
    return send(res,{...result,inviteOrigin:inviteOrigin(req)})
  }
  if(req.method!=='POST' || !['/join','/state','/act'].includes(path)) return send(res,{error:'找不到路径'},404)
  const body=await input(req)
  if(path==='/join') {
    const g=body.code?rooms.get(body.code):newRoom()
    if(!g) throw Error('找不到房间，请核对房间号')
    const token=join(g,body.name)
    if(!body.code&&body.solo===true)startSolo(g,body.size)
    rooms.set(g.code,g)
    return send(res,{code:g.code,token})
  }
  const g=rooms.get(body.code)
  const p=g?.players.find(x=>x.token===body.token)
  if(!p) return send(res,{error:'席位已失效，请重新加入'},401)
  p.lastSeen=Date.now()
  if(path==='/act') {
    act(g,p,body)
    advanceTable(g)
  }
  send(res,{...view(g,p),inviteOrigin:inviteOrigin(req)})
}
export const server=http.createServer((req,res)=>{
  handle(req,res).catch(e=>send(res,{error:e instanceof SyntaxError?'请求格式错误':e.message},400))
})
if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT||3549)
  server.listen(port,'0.0.0.0',()=>console.log('六派争盟 http://localhost:'+port))
}
