import assert from 'node:assert/strict'
import {server} from './server.mjs'
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const origin='http://127.0.0.1:'+server.address().port
async function post(path,body){
 const r=await fetch(origin+'/arena/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 return r.json()
}
const read=seat=>post('state',seat)
const act=(s,v,id)=>post('act',{...s,match:v.match,step:v.step,round:v.round,id})
try{
 for(const f of ['arena','arena-ui.mjs','arena.css','arena-art.mjs','arena.mjs','arena-content.mjs','arena-styles.mjs','arena-reading.mjs']){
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
 const host=await post('join',{scene:'tour',size:2,school:'日月'})
 assert.ok((await post('join',{code:host.code,school:'日月'})).error)
 const guest=await post('join',{code:host.code,school:'少林'})
 const first=await read(host)
 for(let n=1;n<=3;n++){
   const a=await read(host),b=await read(guest)
   assert.deepEqual(a.schools,['日月','少林'])
   assert.equal(a.round,n)
   await act(host,a,'moon');await act(guest,b,'staff')
   const c=await read(host),d=await read(guest)
   await act(host,c,'hold');await act(guest,d,'hold')
   const e=await read(host)
   assert.equal(e.phase,'end')
   const id=['path1','master','again'][n-1]
   const locked=await act(host,e,id)
   assert.equal(locked.voted,id)
   const other=await read(guest)
   assert.ok(!other.voted)
   assert.equal(other.players[0].traits.length,n-1)
   assert.ok((await act(host,e,id)).error)
   await act(guest,other,id)
 }
 assert.ok((await act(host,first,'moon')).error)
 assert.deepEqual((await read(host)).past,[])
 console.log('联机三战选派、修习隔离、过期操作与重开通过')
 console.log('双人至四人交锋联机、暗选隔离、重赛、三种指定陪练通过')
}finally{server.close()}
