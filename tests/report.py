from pathlib import Path
from base64 import b64encode
import json
runs=json.loads(Path('captures/trials.json').read_text())
assert len(runs)==4010
images=['data:image/png;base64,'+b64encode(Path(f'captures/replay-stage-{i:02d}.png').read_bytes()).decode() for i in range(1,11)]
page="""<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Clay Tanks · Field notes</title>
<style>
body{margin:0;background:#f6eedf;color:#35271c;font:16px/1.45 system-ui}main{max-width:1100px;margin:auto;padding:4vw}small{letter-spacing:2px;color:#9f4526;font-weight:bold}h1{font-size:clamp(30px,5vw,58px);letter-spacing:-.06em;line-height:1.05;margin:.32em 0}p{max-width:760px}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(310px,100%),1fr));gap:16px}article{padding:16px;border-radius:13px;background:#fffaf2;box-shadow:0 3px #ded1b9}h2{font-size:20px;margin:0 0 10px}button{font:inherit;border:1px solid #bfab94;border-radius:25px;background:transparent;color:inherit;padding:7px 15px;margin:2px;cursor:pointer}button[aria-pressed=true]{background:#41291e;color:white}nav{margin:24px 0}img{display:block;width:100%;border-radius:7px}.bar{height:9px;display:flex;background:#cebcab;border-radius:6px;overflow:hidden;margin-top:14px}b{display:block;font-size:28px;letter-spacing:-.04em}em{font-size:14px;font-style:normal;color:#6d5145}.map{display:grid;grid-template-columns:repeat(6,1fr);gap:2px;margin:12px 0}.map i{height:12px;border-radius:2px;background:#176d65}footer{margin:25px 0}strong{color:#136b63}
</style><main><small>CLAY TANKS &nbsp; / &nbsp; ALPHA 2</small><h1>Ten rooms. 4,010 trials.</h1>
<p>Each simulated attempt starts fresh and ends at a clear, a hit or 24 seconds. Compare the same strategy across missions. These bots do not measure human difficulty.</p>
<nav></nav><p id=summary></p><p><strong>Teal</strong> clears · <span style="color:#ac4824">Rust</span> hits taken · Sand timeouts. The smaller grids show where the simulated player spent time, darker for more visits within each room.</p>
<section></section><footer>80 seeded runs per moving or firing strategy per room, plus one deterministic idle check per room. Firing strategies exclude idle and unarmed movement. The stronger campaign solver is a separate test. A timeout means the room remained unresolved.</footer></main>
<script>
const data=DATA,images=IMAGES
const names=['Split Rail','Salt Flats','Cut Through','Cold Storage','The Citadel','Crosswind','Salt Quarry','Switchback','Pinwheel','Black Guard']
const filters={fire:'Firing bots',all:'All trials',sentry:'Stationary shooter',rush:'Rush',defend:'Defensive',patrol:'Patrol',evade:'Move only',idle:'Idle'}
const nav=document.querySelector('nav')
function render(key){
 for(const b of nav.children)b.setAttribute('aria-pressed',b.value===key)
 const rows=data.filter(x=>key==='all'||(key==='fire'?!['idle','evade'].includes(x.style):key===x.style))
 const sum=k=>rows.reduce((s,x)=>s+x[k],0)
 document.querySelector('#summary').textContent=rows.length+' trials · '+sum('shots').toLocaleString()+' player shots · '+sum('self')+' enemy self-eliminations · '+sum('friendly')+' friendly-fire losses'
 document.querySelector('section').innerHTML=names.map((name,i)=>{
 const a=rows.filter(x=>x.stage===i+1),n=a.length
 const [w,h,t]=['clear','hit','timeout'].map(k=>a.filter(x=>x.result===k).length)
 const map=a[0].map.map((_,j)=>a.reduce((s,x)=>s+x.map[j],0))
 const heat=map.map(m=>'<i style="opacity:'+(.08+.92*Math.sqrt(m/Math.max(...map)))+'"></i>').join('')
 return '<article><h2>'+String(i+1).padStart(2,'0')+' &nbsp; '+name+'</h2><img alt="'+name+'" src="'+images[i]+'"><div class="bar"><i style="background:#176d65;width:'+100*w/n+'%"></i><i style="background:#bf562e;width:'+100*h/n+'%"></i></div><b>'+(100*w/n).toFixed(1)+'% cleared</b><em>'+w+' clears · '+h+' hits · '+t+' timeouts</em><div class="map">'+heat+'</div></article>'
 }).join('')
}
for(const [key,label] of Object.entries(filters)){const b=document.createElement('button');b.value=key;b.textContent=label;b.onclick=()=>render(key);nav.append(b)}
render('fire')
</script>"""
Path('captures/Field-Notes.html').write_text(page.replace('DATA',json.dumps(runs)).replace('IMAGES',json.dumps(images)))
