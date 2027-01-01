import {chromium} from 'playwright'; import {preview} from 'vite'
const S='/tmp/claude-0/s/617018612293/scratchpad/p/'; import {mkdirSync} from 'node:fs'; mkdirSync(S,{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader'],executablePath:'/opt/pw-browsers/chromium'})
const a=await preview({preview:{host:'127.0.0.1',port:5950}})
const clip=()=>[...document.querySelectorAll('#ui button,#ui input,#ui p,#ui h1,#ui .controls')].filter(e=>e.getClientRects().length&&!e.closest('.log,.records,.guide-list')).flatMap(e=>{const r=e.getBoundingClientRect(),c=e.closest('.card')?.getBoundingClientRect();return r.top<0||r.bottom>innerHeight+1||r.left<0||r.right>innerWidth+1||c&&(r.bottom>c.bottom+1||r.right>c.right+1)||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2)?[(e.dataset.action||e.textContent.slice(0,20))+Math.round(r.bottom)]:[]})
const sizes=()=>{const q=[...document.querySelectorAll('#ui button')].filter(e=>e.getClientRects().length).map(e=>[e.dataset.action,Math.round(e.getBoundingClientRect().height)]);return q.filter(x=>x[1]<44).map(x=>x.join(':')).join(' ')}
await Promise.all([['desk',1280,720,false],['phone',852,393,true],['small',568,320,true]].map(async([n,w,h,m])=>{
 const p=await b.newPage({viewport:{width:w,height:h},hasTouch:m,isMobile:m,reducedMotion:'reduce',deviceScaleFactor:m?2:1});p.setDefaultTimeout(9000);const er=[];p.on('pageerror',e=>er.push(e.message))
 await p.goto(a.resolvedUrls.local[0]+'?qa=1');await p.waitForFunction(()=>qa.state().ready)
 const c=async x=>p.click('[data-action='+x+']'), shot=async k=>{await p.waitForTimeout(250);console.log(n,k,'clip',JSON.stringify(await p.evaluate(clip)),m?'<44: '+await p.evaluate(sizes):'');await p.screenshot({path:S+n+'-'+k+'.png'})}
 await shot('home');await c('garage');await shot('garage');await c('back');await c('choose');await shot('missions');await c('back');await c('settings');await c('tab-controls');await shot('controls');await c('tab-advanced');await c('lab');await shot('log');await p.keyboard.press('Escape');await c('reset');await shot('reset');await c('settings');await c('back')
 await c('classic');await p.waitForFunction(()=>qa.state().ready);await shot('brief1');await c('next');await c('skip');await p.waitForFunction(()=>qa.state().phase==='play'&&qa.state().elapsed>.05);await p.click('#hud [data-action=pause]');await shot('pause');await c('leave');await shot('leave');await c('back');await c('pause')
 await p.evaluate(()=>{qa.end(true)});await p.waitForSelector('h1:text-is("Mission clear!")');await shot('clear')
 await p.evaluate(()=>qa.stage(2));await p.waitForFunction(()=>qa.state().ready);await shot('brief3')
 await p.evaluate(()=>qa.stage(7));await p.waitForFunction(()=>qa.state().ready);for(let i=0;i<3;i++){await c('next');if(await p.locator('[data-action=skip]').count())await c('skip');else{await c('next');await c('skip')};await p.waitForFunction(()=>qa.state().phase==='play');await p.evaluate(()=>qa.end(false));await p.waitForFunction(()=>['hit','over'].includes(qa.state().phase)&&!qa.state().delay);if(i==0)await shot('hit')}
 await shot('over');await c('classic');await shot('fresh');await c('back');console.log(n,await p.locator('h1').innerText());await p.keyboard.press('Escape');await shot('home2');await c('choose');await c('classic');await c('back');console.log(n,'back to missions',await p.locator('#missions').count());console.log(n,er)
}))
await b.close();await a.close()
