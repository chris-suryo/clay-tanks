import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Game, idle} from '../src/game'
import {initial, load, persist} from '../src/save'
import {newStats, ranking, saveRecord} from '../src/records'
function storage(seed: unknown = {}) {
 let data = JSON.stringify(seed)
 return { getItem: () => data, setItem: (_: string, value: string) => { data = value } }
}
test('old saves retain progress without qualifying for records', () => {
 const disk=storage({unlocked:6,run:{stage:5,lives:2,tally:{},checkpoint:{},dead:[],broken:[],taken:false}})
 const save=load(disk), g=new Game(save,()=>persist(save,disk))
 g.resume()
 assert.equal(g.stage,5)
 assert.equal(g.runStats?.history,false)
 assert.deepEqual(ranking(save.records),[])
})
test('Classic deaths and checkpoint resumes persist once and Practice stays isolated', () => {
 const disk=storage(), save=load(disk), g=new Game(save,()=>persist(save,disk))
 g.start('classic'); g.next();g.step(idle());g.lives=1;g.kill(g.player);g.step(idle())
 assert.equal(g.phase,'over')
 assert.equal(g.runStats?.deaths,1)
 assert.equal(save.records.length,1)
 const reload=load(disk), resumed=new Game(reload,()=>persist(reload,disk))
 resumed.resume()
 assert.equal(resumed.runStats?.deaths,1)
 assert.equal(resumed.runStats?.checkpoints,1)
 assert.equal(reload.records.length,1)
 assert.equal(reload.records[0].ended,false)
 const before=JSON.stringify(reload.records)
 resumed.start('practice',0);resumed.next();resumed.step(idle());resumed.kill(resumed.player);resumed.step(idle())
 assert.equal(JSON.stringify(reload.records),before)
})
test('reload mid-action invalidates incomplete timing and death history', () => {
 const disk=storage(),save=load(disk),g=new Game(save,()=>persist(save,disk))
 g.start('classic');g.next();g.step(idle())
 const recovered=new Game(load(disk));recovered.resume()
 assert.equal(recovered.runStats?.history,false)
})
test('ranking, record replacement and awards use complete history', () => {
 const a={...newStats('ace'),progress:25,deaths:2,complete:true,ticks:3000}, b={...newStats('bea'),progress:24,deaths:0}, c={...newStats('cat'),progress:25,deaths:0,complete:true,ticks:5000}
 const ranked=ranking([a,b,c,{...newStats('old',false),progress:25}])
 assert.deepEqual(ranked.map(x=>x.name),['CAT','ACE','BEA'])
 assert.equal(saveRecord([a],{...a,deaths:3}).length,1)
 assert.equal(ranked.filter(r=>r.complete&&r.deaths===0).length,1)
 assert.equal(ranked.filter(r=>r.complete&&r.checkpoints===0).length,2)
 assert.equal(initial.nickname,'PLAYER')
})

test('gold paint requires a verified checkpoint-free completed run', () => {
 const eligible={...newStats('WIN'),progress:25,complete:true,checkpoints:0}
 const restarted={...eligible,checkpoints:1}
 const unknown={...eligible,history:false}
 for (const record of [restarted,unknown]) assert.equal(load(storage({records:[record],paint:4})).paint,0)
 assert.equal(load(storage({records:[eligible],paint:4})).paint,4)
})

test('a completed Classic run awards gold only with no checkpoint restarts', () => {
 for (const checkpoints of [0,1]) {
  const disk=storage({unlocked:25}), save=load(disk), g=new Game(save,()=>persist(save,disk))
  g.start('classic',24)
  assert.ok(g.runStats)
  g.runStats.history=true
  g.runStats.checkpoints=checkpoints
  g.next()
  for(let n=0;n<1000 && g.phase==='play';n++) {
   for(const tank of g.active) if(tank.id) g.kill(tank)
   g.step(idle())
  }
  assert.equal(g.phase,'victory')
  assert.equal(save.records.length,1)
  assert.equal(save.records[0].complete,true)
  save.paint=4
  persist(save,disk)
  assert.equal(load(disk).paint,checkpoints===0?4:0)
 }
})
