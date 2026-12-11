const p=require('puppeteer-core');const fs=require('fs');
(async()=>{const [cls='colossus',view='hero',frames='0',w='720']=process.argv.slice(2);
const b=await p.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await b.newPage();
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.text())});
await pg.setViewport({width:+w,height:+w});
await pg.goto(`http://localhost:8765/scene.html?cls=${cls}&w=${w}&h=${w}${process.env.Q||""}`);
try{await pg.waitForFunction('window.ready',{timeout:60000});}catch(e){console.log('timeout',errs);process.exit(1)}
fs.mkdirSync(`out/${cls}-${view}`,{recursive:true});
const fl=frames.includes('-')?(()=>{const [a,n]=frames.split('-').map(Number);return Array.from({length:n-a},(_,i)=>a+i)})():frames.split(',').map(Number);
const t0=Date.now();
for(const f of fl){const d=await pg.evaluate((t,v)=>window.frame(t,v),f/36,view);fs.writeFileSync(`out/${cls}-${view}/${String(f).padStart(2,'0')}.png`,Buffer.from(d.split(',')[1],'base64'));}
console.log('done',fl.length,'frames',Date.now()-t0,'ms',errs.slice(0,5));await b.close();})();
