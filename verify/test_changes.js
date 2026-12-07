const { chromium } = require("playwright");
(async()=>{
 const b=await chromium.launch({args:["--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
 const p=await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
 const errs=[];p.on("console",m=>{if(m.type()==="error")errs.push(m.text())});p.on("pageerror",e=>errs.push("PE "+e.message));
 await p.goto("http://127.0.0.1:4175/index12.html",{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>window.__archHero&&window.__archHero.ready,null,{timeout:120000});
 await p.evaluate(()=>{window.__archHero._stopLoop();document.documentElement.style.scrollBehavior="auto";});
 await p.waitForTimeout(1000);
 
 // Check logo
 const logo=await p.evaluate(()=>({
  src:document.querySelector('.nav .logo img').src,
  alt:document.querySelector('.nav .logo img').alt,
  height:document.querySelector('.nav .logo img').height,
  width:document.querySelector('.nav .logo img').width
 }));
 
 // Check services section - no svc-detail
 const svcDetail=await p.evaluate(()=>document.querySelector('#svcDetail'));
 const bento=await p.evaluate(()=>document.querySelector('#bento'));
 const cards=await p.evaluate(()=>document.querySelectorAll('#bento .bc').length);
 
 console.log("logo:",JSON.stringify(logo));
 console.log("svcDetail exists:",!!svcDetail);
 console.log("bento exists:",!!bento);
 console.log("cards count:",cards);
 console.log("errors:",errs.length?errs:"NONE");
 await b.close();
})();
