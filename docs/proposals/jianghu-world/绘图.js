const el=id=>document.getElementById(id)
const canvas=el('map'),ctx=canvas.getContext('2d')
const sheet=el('sheet'),frame=el('frame')
const unit=100,margin=55,W=width*unit+margin*2,H=height*unit+margin*2
const world=worldData()
const colors={野:'#d8dab5',镇:'#f8ebc8',关:'#e4ca87',岭:'#9ca59a',沙:'#dbb775',林:'#8fae8c',江:'#70aab0',渡:'#8ac2c5'}
const desc={野:'旷野',镇:'城镇',关:'山口',岭:'山岭',沙:'沙地',林:'林地',江:'江面',渡:'渡口'}
const point=i=>coords(i).map(v=>margin+(v+.5)*unit)
const cells=world.cells
let start=id(11,8),goal=id(12,10),scale=1,limit=6
const base=document.createElement('canvas')
base.width=canvas.width=W; base.height=canvas.height=H
const paint=base.getContext('2d')
let seed=7149
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
function stroke(c,pts,color,size){
  c.strokeStyle=color;c.lineWidth=size;c.beginPath()
  pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y))
  c.stroke()
}
function fill(c,pts,color){
  c.fillStyle=color;c.beginPath()
  for(const [x,y] of pts)c.lineTo(x,y)
  c.closePath();c.fill()
}
function peak(x,y,s){
  const h=s*(.65+random()*.6),a=x-s*.68,b=x+s*.68
  fill(paint,[[a,y],[x-s*.25,y-h*.63],[x,y-h],[x+s*.32,y-h*.49],[b,y]],'#536b60')
  fill(paint,[[a,y],[x-s*.25,y-h*.63],[x,y-h],[x-s*.06,y-h*.58],[x+s*.09,y-h*.39],[x-s*.14,y-h*.24]],'#ced0b7')
  fill(paint,[[x-s*.25,y-h*.63],[x,y-h],[x+s*.2,y-h*.69],[x,y-h*.76],[x-s*.08,y-h*.6]],'#f9efd6')
  stroke(paint,[[a,y],[x-s*.25,y-h*.63],[x,y-h],[x+s*.32,y-h*.49],[b,y]],'#42584f',1.3)
  for(let i=0;i<4;i++)stroke(paint,[[x+s*i*.08,y-h*(.6-i*.09)],[x+s*(.25+i*.085),y-h*.15]],'#31483b88',1.2)
}
function tree(x,y,s){
  stroke(paint,[[x,y],[x,y-s*.9]],'#425449',1.4)
  for(let j=0;j<3;j++){
    const top=y-s*(1-j*.2)
    fill(paint,[[x,top],[x-s*.25,top+s*.48],[x+s*.25,top+s*.48]],j===0?'#365a47':'#4c7356')
  }
}
function landscape(){
  paint.fillStyle='#f2e6c9';paint.fillRect(0,0,W,H)
  paint.save()
  paint.beginPath();paint.rect(margin,margin,width*unit,height*unit);paint.clip()
  for(const cell of cells){
    const [x,y]=point(id(cell.x,cell.y))
    const type=cell.terrain
    paint.fillStyle=type==='镇'?'#dfdbb9':type==='江'||type==='渡'?'#c8cfaa':colors[type]
    paint.fillRect(x-50,y-50,100,100)
    for(let j=0;j<22;j++){
      const u=x-50+random()*100,v=y-50+random()*100
      paint.fillStyle=random()>.45?'#ffffff24':'#4a624819'
      paint.fillRect(u,v,random()*8+2,random()*4+1)
    }
    if(type==='岭'){
      for(let j=0;j<5;j++)peak(x-36+random()*72,y-8+random()*52,30+random()*40)
    }else if(type==='林'){
      for(let j=0;j<15;j++)tree(x-46+random()*92,y-30+random()*80,13+random()*23)
    }else if(type==='沙'){
      for(let j=0;j<5;j++){
        const a=x-44+random()*62,b=y-41+random()*78
        stroke(paint,[[a,b],[a+9,b-4],[a+18,b-3],[a+29,b+1]],'#a8764373',1.6)
      }
    }else if(type==='野'){
      for(let j=0;j<5;j++){
        const a=x-40+random()*80,b=y-40+random()*80
        stroke(paint,[[a-4,b-5],[a,b],[a+4,b-8]],'#75897060',1.4)
      }
    }
  }
  // 河道沿真实网格中心弯曲，渡口与山口都用数据中的坐标。
  const course=river.map((x,y)=>point(id(x,y)))
  course.unshift([course[0][0],0]);course.push([course.at(-1)[0],H])
  paint.lineJoin='round'
  for(const [color,size] of [['#839f86',90],['#dce1c8',85],['#489195',78],['#78b6b8',67],['#a2ccca',3]])stroke(paint,course,color,size)
  for(const [x,y] of course){
    for(let j=0;j<7;j++){
      const a=x-22+random()*38,b=y-42+random()*84
      stroke(paint,[[a,b],[a+13,b-2]],'#d8e9d7a1',2)
    }
  }
  for(const [y] of ferries){
    const [x,v]=point(id(river[y],y))
    for(let j=-6;j<=6;j++)stroke(paint,[[x+j*8,v-12],[x+j*8,v+12]],'#a67945',7)
    for(const t of [-12,12])stroke(paint,[[x-52,v+t],[x+52,v+t]],'#604422',3)
  }
  for(const key of passes.keys()){
    const [x,y]=point(id(...key.split(',').map(Number)))
    for(const sign of [-1,1])stroke(paint,[[x-35,y+sign*15],[x+35,y+sign*15]],'#90733f',3)
  }
  paint.restore()
  paint.strokeStyle='#726a4a';paint.lineWidth=3;paint.strokeRect(margin,margin,unit*width,unit*height)
  paint.fillStyle='#3d5043';paint.textAlign='center';paint.textBaseline='middle';paint.font='bold 25px sans-serif'
  for(let x=0;x<width;x++)for(const y of [margin/2,H-margin/2])paint.fillText(label(x).slice(0,-1),point(x)[0],y)
  for(let y=0;y<height;y++)for(const x of [margin/2,W-margin/2])paint.fillText(y+1,x,point(id(0,y))[1])
}
landscape()
function mark(i,fillColor,outline,size){
  const [x,y]=point(i)
  ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=fillColor;ctx.fill()
  ctx.strokeStyle=outline;ctx.lineWidth=4;ctx.stroke()
}
function draw(clean=false){
  const reach=travel(start,limit),full=travel(start,200)
  ctx.drawImage(base,0,0)
  if(!clean&&el('range').checked){
    ctx.fillStyle='#edbc4a6b'
    for(let i=0;i<cells.length;i++)if(reach.dist[i]<Infinity){
      const [x,y]=point(i);ctx.fillRect(x-49,y-49,98,98)
    }
  }
  if(clean||el('grid').checked){
    for(let x=0;x<=width;x++)stroke(ctx,[[margin+x*unit,margin],[margin+x*unit,H-margin]],'#28473855',1.4)
    for(let y=0;y<=height;y++)stroke(ctx,[[margin,margin+y*unit],[W-margin,margin+y*unit]],'#28473855',1.4)
  }
  if(clean||el('region').checked){
    ctx.setLineDash([8,9])
    for(const x of [9,19])stroke(ctx,[[margin+x*unit,margin],[margin+x*unit,H-margin]],'#6955379f',3)
    stroke(ctx,[[margin,margin+9*unit],[W-margin,margin+9*unit]],'#6955379f',3)
    ctx.setLineDash([])
    ctx.textAlign='center';ctx.font='bold 55px "Songti SC",serif'
    for(const [i,[x,y]] of [[3,1],[13,1],[26,2],[2,10],[15,17],[26,10]].entries()){
      const [cx,cy]=point(id(x,y))
      ctx.strokeStyle='#f1e7cd';ctx.lineWidth=7;ctx.strokeText(zones[i],cx,cy)
      ctx.fillStyle='#314b3a';ctx.fillText(zones[i],cx,cy)
    }
  }
  const path=[goal]
  while(path[0]!==start)path.unshift(full.prev[path[0]])
  const line=path.map(point)
  ctx.lineJoin='round';ctx.lineCap='round'
  if(!clean){stroke(ctx,line,'#fff9e9',16);stroke(ctx,line,'#b43622',9)}
  for(const cell of cells){
    if(!cell.name)continue
    const i=id(cell.x,cell.y),[x,y]=point(i)
    const special=!cell.action
    mark(i,special?'#a77a37':'#803c2f','#fff2d3',special?13:19)
    if(!special){
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 23px sans-serif';ctx.fillStyle='#fffbea'
      ctx.fillText(markets[cell.action],x,y)
    }
    if(clean||el('names').checked){
      ctx.font='bold 32px "PingFang SC",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
      const w=ctx.measureText(cell.name).width+16
      const cx=Math.max(margin+w/2,Math.min(W-margin-w/2,x))
      const cy=cell.y===height-1?y-42:y+42
      ctx.fillStyle='#f9f4deed';ctx.fillRect(cx-w/2,cy-21,w,42)
      ctx.fillStyle='#26392f';ctx.fillText(cell.name,cx,cy)
    }
  }
  if(clean)return
  for(const [i,color] of [[start,'#164b3c'],[goal,'#b5351f']]){
    const [x,y]=point(i)
    ctx.beginPath();ctx.arc(x,y,33,0,Math.PI*2);ctx.strokeStyle='#fff9e9';ctx.lineWidth=12;ctx.stroke()
    ctx.strokeStyle=color;ctx.lineWidth=7;ctx.stroke()
  }
  const place=cells[goal],origin=cells[start],d=full.dist[goal]
  el('place').textContent=place.name||desc[place.terrain]
  el('coordinate').textContent=place.id
  el('placeInfo').textContent=place.region+' · '+desc[place.terrain]+' · 入格 '+place.cost+' 点'+(place.action?' · '+place.action+'／'+markets[place.action]:'')
  el('origin').textContent=(origin.name||desc[origin.terrain])+' '+origin.id
  el('where').value=place.name?String(goal):''
  el('route').innerHTML='<b>'+d+' 点脚程</b>　'+(d<=limit?'本轮可达':'还差 '+(d-limit)+' 点')+'<div id="trip">'+path.map(i=>cells[i].id).join(' → ')+'</div>'
  const nearby=cells.filter(c=>c.action&&reach.dist[id(c.x,c.y)]<Infinity).sort((a,b)=>reach.dist[id(a.x,a.y)]-reach.dist[id(b.x,b.y)])
  el('summary').textContent='本轮能到 '+reach.dist.filter(Number.isFinite).length+' 格，含 '+nearby.length+' 处据点'
  el('reach').replaceChildren(...nearby.map(c=>{
    const button=document.createElement('button')
    const i=id(c.x,c.y)
    button.textContent=c.name+' '+reach.dist[i];button.onclick=()=>choose(i,true)
    return button
  }))
}
function fit(){
  const w=Math.max(760,frame.clientWidth*scale)
  sheet.style.width=w+'px'
  canvas.style.width=w+'px'
  canvas.style.height=w*H/W+'px'
}
function center(i){
  const [x,y]=point(i)
  frame.scrollLeft=x*canvas.clientWidth/W-frame.clientWidth/2
  frame.scrollTop=y*canvas.clientHeight/H-frame.clientHeight/2
}
function choose(i,scroll=false){goal=i;draw();if(scroll)center(i)}
canvas.onclick=e=>{
  const box=canvas.getBoundingClientRect(),x=Math.floor(((e.clientX-box.left)*W/box.width-margin)/unit),y=Math.floor(((e.clientY-box.top)*H/box.height-margin)/unit)
  if(x>=0&&y>=0&&x<width&&y<height)choose(id(x,y))
}
el('where').add(new Option('选择地点',''))
for(const region of zones){
  const group=document.createElement('optgroup');group.label=region
  for(const c of cells.filter(c=>c.name&&c.region===region))group.append(new Option(c.name+' · '+c.id,id(c.x,c.y)))
  el('where').append(group)
}
for(let i=1;i<=12;i++)el('limit').add(new Option(i+' 点',i))
el('limit').value=limit
el('limit').onchange=e=>{limit=Number(e.target.value);draw()}
el('where').onchange=e=>{if(e.target.value!=='')choose(Number(e.target.value),true)}
el('start').onclick=()=>{start=goal;draw()}
el('clear').onclick=()=>{start=id(11,8);limit=6;el('limit').value=6;choose(id(12,10),true)}
el('legend').innerHTML=Object.keys(desc).map(t=>'<span><i class="key" style="background:'+colors[t]+'"></i>'+desc[t]+' '+cost[t]+'</span>').join('')+'<span>沿江 1</span>'
for(const name of ['grid','names','region','range'])el(name).onchange=draw
for(const [key,factor] of [['in',1.35],['out',1/1.35],['fit',0]])el(key).onclick=()=>{scale=Math.max(1,Math.min(4,scale*factor));fit();center(goal)}
el('export').onclick=()=>{
  draw(true)
  const a=document.createElement('a')
  a.download='武林-山河图.png'
  a.href=canvas.toDataURL()
  draw()
  a.click()
}
window.addEventListener('beforeprint',()=>draw(true))
window.addEventListener('afterprint',()=>draw())
el('print').onclick=()=>window.print()
window.onresize=fit
fit();draw()
