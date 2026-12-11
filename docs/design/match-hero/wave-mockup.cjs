const { chromium } = require('playwright');const fs=require('fs');
// Run from the repo root: node docs/design/match-hero/wave-mockup.cjs
const path=require('path');const F=path.resolve('node_modules/@fontsource-variable');const OUT=__dirname;
const css=`@font-face{font-family:Inter;src:url(file://${F}/inter/files/inter-latin-wght-normal.woff2);font-weight:100 900}
@font-face{font-family:Baloo;src:url(file://${F}/baloo-2/files/baloo-2-latin-wght-normal.woff2);font-weight:400 800}
*{box-sizing:border-box;margin:0}body{font-family:Inter;background:#fff}
.hero{position:relative;overflow:hidden;background:#000}
.fade{position:absolute;inset:0;background:linear-gradient(180deg,#0000 50%,#0009 78%,#000d)}
.info{position:absolute;left:0;right:0;bottom:0;color:#fff;z-index:9}
.pill{display:inline-block;background:#fff;color:#1d4f80;border-radius:999px;padding:4px 12px;font-weight:600;font-size:13px}
h1{font-family:Baloo;font-weight:800;line-height:1.02;text-shadow:0 3px 18px #0008}
.btn{display:inline-block;background:#2ad489;color:#0b3b28;font-weight:700;border-radius:12px;padding:12px 22px}
.body{padding:20px;color:#374151;background:#f9fafb}.body h2{font-family:Baloo;font-size:22px;color:#111827;margin-bottom:6px}`;
let uid=0;
// fabric(W,H,leftContent,rightContent): two cloths waving, blended through a soft diagonal seam
function fabric(W,H,L,R,seed){const id='w'+(uid++);const n=Math.round(W/120)+3;
 // sinusoidal light/shadow bands = folds
 const stops=[];for(let i=0;i<=60;i++){const x=i/60,v=Math.sin(x*Math.PI*2*(W/420)+1.3)*.55+Math.sin(x*Math.PI*2*(W/170)+.4)*.25;
  stops.push(`<stop offset="${x}" stop-color="${v>0?'#fff':'#000'}" stop-opacity="${Math.abs(v)*.42}"/>`)}
 return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0">
 <defs><filter id="${id}f" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="${2.4/W} ${0.9/H}" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${W*.07}" xChannelSelector="R" yChannelSelector="G"/></filter>
 <linearGradient id="${id}g" x1="0" x2="1" y1="0" y2="0.18">${stops.join('')}</linearGradient>
 <linearGradient id="${id}m" x1="0" x2="1" y1="0" y2="0.25"><stop offset=".38" stop-color="#fff"/><stop offset=".62" stop-color="#000"/></linearGradient>
 <mask id="${id}mk"><rect x="-10%" y="-10%" width="120%" height="120%" fill="url(#${id}m)"/></mask></defs>
 <g filter="url(#${id}f)"><g transform="translate(${-W*.06} ${-H*.08}) scale(1.12 1.16)">
  <g>${R(W,H)}</g><g mask="url(#${id}mk)">${L(W,H)}</g>
  <rect width="${W}" height="${H}" fill="url(#${id}g)"/></g></g></svg>`}
// flags drawn into a region (x0..x1 of W) at their own proportions, centred
const dk=(x,w,H)=>{const u=H/28;return `<rect x="-200" width="${w+400}" height="${H}" fill="#c8102e"/><rect x="${x+w*.5-u*2-u*4}" width="${u*4}" height="${H}" fill="#fff"/><rect x="-200" y="${u*12}" width="${w+400}" height="${u*4}" fill="#fff"/>`};
const sco=(x,w,H)=>`<rect x="-200" width="${x+w+400}" height="${H}" fill="#005eb8"/><path d="M${x} 0L${x+w} ${H}M${x+w} 0L${x} ${H}" stroke="#fff" stroke-width="${H*.2}"/>`;
const cloth=(c,band)=>(x,w,H)=>`<rect x="${x}" width="${w}" height="${H}" fill="${c}"/>`;
const crest=(fill,txt,s)=>`<svg width="${s}" height="${s*1.15}" viewBox="0 0 100 115"><path d="M50 3 L95 15 V55 C95 85 72 104 50 112 C28 104 5 85 5 55 V15 Z" fill="${fill}" stroke="#0b2a6b" stroke-width="5"/><text x="50" y="66" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="28" fill="#0b2a6b">${txt}</text></svg>`;
const M={
 nat:{t:'Danmark – Skotland',pill:'Officiel · VM-kvalifikation',d:'Tir. 18. nov. kl. 20.45 · Parken',
  L:(W,H)=>dk(0,W*.75,H),R:(W,H)=>sco(W*.15,W*.85,H),marks:null},
 club:{t:'FC København – Brøndby IF',pill:'Officiel · Superliga',d:'Søn. 14. dec. kl. 15.00 · Parken',
  L:(W,H)=>cloth('#0b3a8c','#ffffff')(-200,W+400,H),R:(W,H)=>cloth('#ffd400','#0b2a6b')(-200,W+400,H),
  marks:s=>[crest('#fff','FCK',s),crest('#ffd400','BIF',s)]}};
const page=(k,mob)=>{const m=M[k],W=mob?390:1280,H=mob?440:560,s=mob?100:220;
 const marks=m.marks?`<div style="position:absolute;inset:0;display:flex;justify-content:space-between;align-items:flex-start;padding:${mob?H*.07:H*.1}px ${mob?W*.1:W*.14}px">
   <div style="filter:drop-shadow(0 14px 22px #0007);transform:rotate(-6deg)">${m.marks(s)[0]}</div><div style="filter:drop-shadow(0 14px 22px #0007);transform:rotate(6deg)">${m.marks(s)[1]}</div></div>`:'';
 const info=mob?`<div class="info" style="padding:0 20px 22px"><span class="pill">${m.pill}</span><h1 style="font-size:34px;margin-top:8px">${m.t}</h1><div style="font-size:15px;opacity:.92;margin-top:4px">${m.d}</div></div>`
 :`<div class="info"><div style="max-width:1100px;margin:0 auto;padding:0 40px 36px;display:flex;align-items:flex-end;justify-content:space-between"><div><span class="pill">${m.pill}</span><h1 style="font-size:60px;margin-top:10px">${m.t}</h1><div style="font-size:18px;opacity:.92;margin-top:6px">${m.d}</div></div><span class="btn">Jeg skal med</span></div></div>`;
 return `<div class="hero" style="width:${W}px;height:${H}px">${fabric(W,H,m.L,m.R,k==='nat'?3:7)}${marks}<div class="fade"></div>${info}</div>`+(mob?`<div class="body" style="width:390px"><span class="btn" style="display:block;text-align:center">Jeg skal med</span><h2 style="margin-top:18px">Find en at følges med</h2><p>3 andre fra GoBuddy skal med.</p></div>`:'')};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:2000,height:800},deviceScaleFactor:1});
const HTML=path.join(OUT,'.wave-mockup.html');fs.writeFileSync(HTML,`<style>${css}</style><div style="display:flex;gap:30px;width:max-content">
<div style="display:flex;flex-direction:column;gap:30px">${page('nat',0)}${page('club',0)}</div><div>${page('nat',1)}</div><div>${page('club',1)}</div></div>`);
await p.goto('file://'+HTML);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);
await p.screenshot({path:path.join(OUT,'wavy-mockup.png'),fullPage:true});await b.close();fs.unlinkSync(HTML)})();
