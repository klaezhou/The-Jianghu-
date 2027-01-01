import assert from 'node:assert/strict'
import {server} from './server.mjs'
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port
async function post(path,body){
 const r=await fetch(origin+'/arena/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 return r.json()
}
const read=seat=>post('state',seat)
const act=(s,v,id)=>post('act',{...s,step:v.step,round:v.round,id})
try{
 for(const f of ['arena','arena-ui.mjs','arena.css','arena-art.mjs','arena.mjs']){
   const res=await fetch(origin+'/'+f)
   assert.equal(res.status,200,f)
   if(f==='arena')assert.match(await res.text(),/arena-ui.mjs/)
 }
 for(const size of [2,3,4]){
   const host=await post('join',{size,school:'华山',name:'一'})
   assert.ok(host.token,JSON.stringify(host))
   const seats=[host]
   for(let i=1;i<size;i++)seats.push(await post('join',{code:host.code,name:String(i)}))
   assert.ok((await post('join',{code:host.code,name:'迟到'})).error)
   const before=await read(host)
   assert.ok((await read({...host,token:'wrong'})).error)
   const send=async (i,id)=>{const v=await act(seats[i],await read(seats[i]),id);assert.ok(!v.error,v.error);return v}
   await send(0,'fly')
   const other=JSON.stringify(await read(seats[1]))
   assert.ok(!other.includes('fly')&&!other.includes(host.token))
   assert.ok((await act(host,before,'heavy')).error)
   await send(1,'qi')
   for(let i=2;i<size;i++)await send(i,'guard')
   await send(0,'return+tassel')
   await send(1,size===4?'mirror:0+palm:break':'mirror:0')
   for(let i=2;i<size;i++)await send(i,'hold')
   assert.ok((await read(host)).block)
   for(let i=0;i<size;i++)await send(i,i?'cut':'leave')
   assert.equal((await read(host)).phase,'end')
   for(let i=0;i<size;i++)await send(i,'again')
   assert.equal((await read(host)).round,2)
   assert.ok((await act(host,before,'fly')).error)
 }
 for(const [school,scene,first,second] of [['华山','assist','fly','return+tassel'],['华山','hold','fly','return'],['武当','double','qi','mirror:1+palm:break']]){
   const seat=await post('join',{school,scene,solo:true,size:scene==='double'?4:2})
   let v=await read(seat)
   assert.ok(v.players.slice(1).every(p=>p.ready))
   v=await act(seat,v,first)
   assert.equal(v.phase,'answer')
   v=await act(seat,v,second)
   assert.equal(v.phase,'chase')
   assert.equal(v.block,scene==='assist')
   v=await act(seat,v,'cut')
   assert.equal(v.phase,'end')
 }
 console.log('双人至四人交锋联机、暗选隔离、重赛、三种指定陪练通过')
}finally{server.close()}
