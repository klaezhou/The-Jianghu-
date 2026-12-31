// 格子从西到东 A–AD，从北到南 1–18。地图、寻路与打印共用同一份数据。
const width=30, height=18
const river=[22,22,21,20,20,19,18,17,17,16,15,15,16,17,18,19,20,21]
const ridges=[8,8,9,9,10,10,9,8,8,8,7,7,7,8,9,9,10,11]
const passes=new Map([['9,3','玉门古道'],['8,9','陇山隘口'],['7,13','剑门关']])
const ferries=new Map([[4,'北津渡'],[9,'洛水渡'],[14,'南浦渡']])
const zones=['河西','塞北','燕蓟','巴蜀','中原','江南']
const zone=(x,y)=>zones[(y<9?0:3)+(x<9?0:x<19?1:2)]
const sites=[
  ['玉门关',2,3,'赈济'],['大漠商栈',5,5,'取银'],['祁连剑冢',7,2,'取经'],['敦煌',4,7,'设宴'],
  ['雁门关',12,3,'赈济'],['太原',15,5,'取银'],['恒山',17,2,'取经'],['晋阳校场',13,7,'比武'],
  ['燕京',25,3,'揭函'],['渔阳',28,5,'取银'],['蓟北驿',23,7,'设宴'],['沧州',26,8,'比武'],
  ['川西栈道',3,12,'取银'],['蜀中剑阁',6,10,'取经'],['锦官城',5,14,'设宴'],['峨眉',3,17,'赈济'],
  ['洛阳',12,10,'揭函'],['中原镖局',11,8,'取银'],['武当山',10,13,'比武'],['襄阳',14,15,'赈济'],
  ['扬州',22,11,'设宴'],['江南藏经阁',24,14,'取经'],['临安',26,16,'揭函'],['钱塘渡',28,12,'取银'],
  ['听雨楼',16,8,'买函'],['烟波楼',20,13,'买函'],['荆州',13,12,'取银'],['东海楼',29,9,'买函']
]
const markets={取银:'武',取经:'谋',赈济:'望',设宴:'望',揭函:'谋',买函:'谋',比武:'武'}
const id=(x,y)=>y*width+x
const coords=i=>[i%width,Math.floor(i/width)]
function label(i){
  const [x,y]=coords(i)
  return (x<26?String.fromCharCode(65+x):'A'+String.fromCharCode(65+x-26))+(y+1)
}
const named=new Map(sites.map(s=>[id(s[1],s[2]),s]))
function ground(x,y){
  if(x===river[y])return ferries.has(y)?'渡':'江'
  if(passes.has(x+','+y))return '关'
  // 山口东西两侧为谷道，避免出现三面被山岭围住的孤立低成本格。
  if(passes.has((x-1)+','+y)||passes.has((x+1)+','+y))return '野'
  if(named.has(id(x,y)))return '镇'
  if(Math.abs(x-ridges[y])<1.3 || (x>23 && y<2) || (x<6 && y>15))return '岭'
  if(x<7&&y<8)return '沙'
  if((x<8&&y>8)||(x>20&&y>10)||(x>12&&x<17&&y<5))return '林'
  return '野'
}
const cost={渡:1,江:2,关:1,镇:1,岭:3,沙:2,林:2,野:1}
function neighbours(i){
  const [x,y]=coords(i)
  const out=[]
  if(x)out.push(i-1)
  if(x+1<width)out.push(i+1)
  if(y)out.push(i-width)
  if(y+1<height)out.push(i+width)
  if(x===river[y])for(const next of [y-1,y+1]){
    if(next>=0&&next<height&&river[next]!==x)out.push(id(river[next],next))
  }
  return out
}
function step(a,b){
  const first=ground(...coords(a)), next=ground(...coords(b))
  return ['江','渡'].includes(first)&&['江','渡'].includes(next)?1:cost[next]
}
function travel(start,limit=6){
  const dist=new Array(width*height).fill(Infinity),prev=[]
  const waiting=new Set([start])
  dist[start]=0
  while(waiting.size){
    let at=-1
    for(const i of waiting)if(at<0||dist[i]<dist[at])at=i
    waiting.delete(at)
    for(const next of neighbours(at)){
      const d=dist[at]+step(at,next)
      if(d<dist[next]&&d<=limit){dist[next]=d;prev[next]=at;waiting.add(next)}
    }
  }
  return {dist,prev}
}
function worldData(){
  const cells=Array.from({length:width*height},(_,i)=>{
    const [x,y]=coords(i),terrain=ground(x,y),site=named.get(i)
    const name=site?.[0]||passes.get(x+','+y)||(terrain==='渡'?ferries.get(y):null)
    return {id:label(i),x,y,region:zone(x,y),terrain,cost:cost[terrain],name,action:site?.[3]||null,
      exits:neighbours(i).map(j=>({to:label(j),cost:step(i,j)}))}
  })
  return {version:1,width,height,origin:'NW',regions:zones,cells}
}
