const { chromium } = require("playwright");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
 const errs=[];p.on("console",m=>{if(m.type()==="error")errs.push(m.text())});p.on("pageerror",e=>errs.push("PE "+e.message));
 await p.goto("http://127.0.0.1:4174/index.html",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.__archHero&&window.__archHero.ready,null,{timeout:120000});
 await p.evaluate(()=>{window.__archHero._stopLoop();document.documentElement.style.scrollBehavior="auto";});
 await p.waitForTimeout(1000);
 const r=await p.evaluate(()=>({
  imgs:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src),
  sections:['shift','services','capacity','how','why','quality','partner'].map(id=>!!document.getElementById(id)),
  scrollW:document.documentElement.scrollWidth
 }));
 console.log("broken imgs:",r.imgs.length?r.imgs:"NONE");
 console.log("sections:",r.sections);
 console.log("scrollW:",r.scrollW);
 console.log("errors:",errs.length?errs:"NONE");
 await b.close();
})();
