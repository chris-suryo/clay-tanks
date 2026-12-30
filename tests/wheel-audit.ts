import {levels} from '../src/levels'
import {Wheel} from '../src/wheel'
import {distWall,R,d,move} from '../src/physics'
for (const stage of [20,21,23,24]) {
 const level=levels[stage]; let cases=0, failures=0, jumps=0, noEscape=0
 let first=''
 for(let x=1;x<29;x+=1.1) for(let y=1;y<16;y+=1.1) {
  const wheels=level.wheels!.map(([a,b,c])=>new Wheel(a,b,c))
  const stat=[...level.blocks,...(level.pits||[])].map(([x,y,w,h])=>({x,y,w,h,soft:false,gone:false}))
  const walls=[...stat,...wheels.flatMap(w=>w.blocks)]
  const t={x,y}; if(wheels.every(w=>d(w,t)>4)||walls.some(w=>distWall(t,w)<R+0.02)) continue
  cases++
  for(let i=0;i<850;i++) {
   const prev={...t}; for(const wheel of wheels) wheel.advance([t],[],[],walls)
   const collision=walls.some(w=>distWall(t,w)<R-0.0001)||t.x<R||t.y<R||t.x>30-R||t.y>17-R
   if (collision) { failures++; if(!first) first=`${x.toFixed(2)},${y.toFixed(2)} tick ${i} -> ${t.x.toFixed(3)},${t.y.toFixed(3)}`;break }
   if(d(prev,t)>0.3) {jumps++; if(!first)first=`jump ${x},${y} tick ${i} distance ${d(prev,t)}`;break}
   if(i%120===0){let escaped=false;for(let j=0;j<16;j++){const q={...t}; move(q,Math.cos(j*Math.PI/8)*0.2,Math.sin(j*Math.PI/8)*0.2,walls,[q]); if(d(q,t)>0.04)escaped=true} if(!escaped){noEscape++;if(!first)first=`stuck ${x},${y} tick ${i}`;break}}
  }
 }
 console.log(stage+1,level.name,{cases,failures,jumps,noEscape,first})
}
