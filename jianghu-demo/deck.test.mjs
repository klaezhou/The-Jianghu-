import assert from 'node:assert/strict'
import {resolveStyle,variants,common,commonKeys,encounters} from './content.mjs'
assert.equal(variants.length,6)
assert.equal(common.length,9)
assert.equal(encounters.length,10)
const play=(sect,key,ctx={})=>resolveStyle({sect,training:[0,0,0],guard:3,blades:1,charged:true},[{key}],{wave:2,last:true,left:1,helpers:2,partner:1,partnerPlayed:true,...ctx})
for(let i=0;i<6;i++){
 assert.equal(play(i,'secret').power,[4,4,4,4,4,4][i])
 assert.equal(play(i,'seal').power,3)
}
assert.equal(play(0,'seal').guard,6)
assert.ok(play(1,'seal').charged)
assert.equal(play(2,'seal').blades,2)
assert.equal(play(5,'seal').bait,true)
assert.equal(play(2,'finish').power,3)
assert.equal(play(2,'finish',{last:false}).power,3)
for(const k of commonKeys)assert.ok(Number.isFinite(play(1,k).power))
const combo=resolveStyle({sect:2,training:[0,0,0],blades:0},[{key:'secret'},{key:'scheme'}],{wave:1,left:0,helpers:0})
assert.equal(combo.power,10)
assert.equal(combo.blades,1)
