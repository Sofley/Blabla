// Renders the five launcher icons (A–E) into Android mipmap PNGs.
// Usage: node tools/render_icons.js   (needs Playwright with Chromium)
const {chromium}=require('playwright'); const fs=require('fs'); const path=require('path');
const RES=path.join(__dirname,'..','app','src','main','res');
const icons=require('./icons.json');
const DENS={mdpi:1,hdpi:1.5,xhdpi:2,xxhdpi:3,xxxhdpi:4};
const SCALE=0.78; // keep artwork inside the adaptive-icon safe zone
const fg=b=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><g transform="translate(54 54) scale(${SCALE}) translate(-54 -54)">${b}</g></svg>`;
const full=(bg,b)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${bg}<g transform="translate(54 54) scale(${SCALE}) translate(-54 -54)">${b}</g></svg>`;
(async()=>{
  const br=await chromium.launch(); const p=await br.newPage();
  const shot=async(svg,px,file,round)=>{ await p.setViewportSize({width:px,height:px});
    await p.setContent(`<html><body style="margin:0;background:transparent"><div id="i" style="width:${px}px;height:${px}px;${round?`border-radius:${px*0.22}px;overflow:hidden;`:''}">${svg.replace('<svg ','<svg width="'+px+'" height="'+px+'" ')}</div></body></html>`);
    fs.mkdirSync(path.dirname(file),{recursive:true}); await p.locator('#i').screenshot({path:file,omitBackground:true}); };
  for(const [k,ic] of Object.entries(icons)){ const l=k.toLowerCase();
    for(const [d,m] of Object.entries(DENS)){
      await shot(fg(ic.fg),108*m,`${RES}/mipmap-${d}/ic_${l}_fg.png`);
      if(ic.bgImage) await shot(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${ic.bg}</svg>`,108*m,`${RES}/mipmap-${d}/ic_${l}_bg.png`);
      await shot(full(ic.bg,ic.fg),48*m,`${RES}/mipmap-${d}/ic_${l}.png`,true);
    }
    const bgRef=ic.bgImage?`@mipmap/ic_${l}_bg`:`@color/ic_${l}`;
    fs.writeFileSync(`${RES}/mipmap-anydpi-v26/ic_${l}.xml`,`<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="${bgRef}" />\n    <foreground android:drawable="@mipmap/ic_${l}_fg" />\n</adaptive-icon>\n`);
  }
  await br.close(); console.log('icons done');
})();
