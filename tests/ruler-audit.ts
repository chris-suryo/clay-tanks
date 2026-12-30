import {Game,idle} from '../src/game'
import {initial} from '../src/save'
import {distWall,R,d} from '../src/physics'
for(let stage=10;stage<=14;stage++) { let cases=0, overlaps=0, escaped=0, skipped=0
 const proto=new Game({...initial,unlocked:25});proto.start('practice',stage);proto.next()
 const n=proto.walls.filter(w=>w.rail).length
 for(let ri=0;ri<n;ri++) for(const role of [0,1]) for(const side of [0,1,2,3]) {
  const g=new Game({...initial,unlocked:25});g.start('practice',stage);g.next();g.ai=()=>{}
  const rails=g.walls.filter(w=>w.rail); const wall=rails[ri]; const rail=wall.rail!;rail.time=rail.period/4; wall.x=rail.x+rail.dx/2;wall.y=rail.y+rail.dy/2
  const actor=g.tanks[role]; const other=g.tanks[role?0:1]; for(const t of g.tanks.slice(2))t.alive=false
  Object.assign(other,{x:28,y:15,cool:999});Object.assign(actor,{x:side===0?wall.x-R-.02:side===1?wall.x+wall.w+R+.02:wall.x+wall.w/2,y:side===2?wall.y-R-.02:side===3?wall.y+wall.h+R+.02:wall.y+wall.h/2,cool:999})
  if(actor.x<R||actor.y<R||actor.x>30-R||actor.y>17-R||g.walls.some(w=>distWall(actor,w)<R)||d(actor,other)<2*R){skipped++;continue}
  cases++
  for(let i=0;i<850;i++){g.step(idle());if(g.walls.some(w=>distWall(actor,w)<R-1e-4)||d(actor,other)<2*R-1e-4){overlaps++;break}}
  const before={x:actor.x,y:actor.y}; let possible=false; for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){actor.x=before.x;actor.y=before.y;g.drive(actor,Math.atan2(y,x),3.86);if(d(before,actor)>.005)possible=true} if(possible)escaped++
 }
 console.log(stage+1,{cases,skipped,overlaps,escaped})
}
