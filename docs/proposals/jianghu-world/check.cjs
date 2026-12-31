const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const file = name => path.join(__dirname, name)
const code = fs.readFileSync(file('山河.js'), 'utf8')
const {data, travel} = vm.runInNewContext(code + '\n({data:worldData(),travel})')
const json = JSON.stringify(data, null, 2)
if (process.argv.includes('--write')) fs.writeFileSync(file('world.json'), json)
assert.equal(fs.readFileSync(file('world.json'), 'utf8'), json, 'JSON 与地图源数据不一致')
const cells = data.cells
const ids = new Map(cells.map((c, i) => [c.id, i]))
assert.equal(ids.size, 540)
assert.equal(cells.filter(c => c.action).length, 28)
assert.equal(new Set(cells.filter(c => c.name).map(c => c.name)).size, 34)
for (const [i, cell] of cells.entries()) {
  assert.equal(cell.x + cell.y * data.width, i)
  const exits = new Set()
  for (const edge of cell.exits) {
    const target = cells[ids.get(edge.to)]
    assert.ok(target && target.exits.some(back => back.to === cell.id))
    assert.ok(edge.cost >= 1 && edge.cost <= 3)
    assert.ok(!exits.has(edge.to))
    exits.add(edge.to)
  }
  if (cell.terrain === '关') {
    assert.ok(cell.exits.some(e => cells[ids.get(e.to)].x < cell.x && e.cost === 1))
    assert.ok(cell.exits.some(e => cells[ids.get(e.to)].x > cell.x && e.cost === 1))
  }
  const {dist, prev} = travel(i, Infinity)
  assert.ok(dist.every(Number.isFinite))
  for (const [n, target] of cells.entries()) {
    if (n === i) continue
    const source = cells[prev[n]]
    assert.equal(dist[n], dist[prev[n]] + source.exits.find(e => e.to === target.id).cost)
    for (const e of target.exits) assert.ok(dist[ids.get(e.to)] <= dist[n] + e.cost)
  }
}
for (const [a,b,cost] of [['L9','M11',3],['L9','K14',6],['K14','M11',5],['I4','K4',2],['Q10','P11',1],['Q9','Q10',1]]) {
  assert.equal(travel(ids.get(a),cost).dist[ids.get(b)],cost)
  assert.equal(travel(ids.get(a),cost-1).dist[ids.get(b)],Infinity)
}
console.log('地图校验通过，540 格、28 处据点、6 处通道、全部起点的最短路及脚程边界。')
