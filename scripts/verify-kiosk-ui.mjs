import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Use a built local server with test-only configuration. Never probe a deployment.
const app = new URL(process.env.CQA_UI_BASE_URL || 'http://127.0.0.1:3100/');
assert(app.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(app.hostname),
  'Run the kiosk UI check against a local HTTP server only.');
const browser = await chromium.launch({
  executablePath: process.env.CQA_UI_BROWSER_EXECUTABLE,
  headless: true, args: ['--no-sandbox']
});
try{
 for(const viewport of [{width:390,height:360},{width:1440,height:900}]){
  const context=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===app.origin?r.continue():r.abort());
  const p=await context.newPage();
  await p.goto(new URL('/',app).href,{waitUntil:'load',timeout:120000});
  const cabinet=p.locator('[data-cqa-cabinet]');
  const nav=cabinet.getByRole('navigation',{name:'Choose a destination'});
  assert.deepEqual((await nav.getByRole('link').allTextContents()).map(x=>x.trim()),['Home','Marketplace','Pricing','My Dashboard']);
  await cabinet.getByRole('link',{name:'Build My Machine'}).waitFor();
  for(const key of await cabinet.getByRole('group',{name:'Vending niches'}).getByRole('button').all()){
   await key.click();
   const shelf=cabinet.getByRole('group',{name:(await key.innerText()).trim()+' offers'});
   assert.equal(await shelf.locator('[data-cqa-offer-card]').count(),3);
   assert.equal(await shelf.locator('[data-cqa-offer-card] img').count(),3);
  }
  assert.equal(await cabinet.getByRole('group',{name:'Featured Activewear shelf'}).getByText('Price TBC').count(),3);
  const push=cabinet.getByRole('button',{name:'Push to browse Marketplace'});
  if(viewport.width===390){
    // Scroll PUSH near the top to reproduce a compartment opening above the screen.
    await push.evaluate(button=>window.scrollBy({top:button.getBoundingClientRect().top-24,behavior:'instant'}));
  }
  await push.evaluate(button=>button.focus({preventScroll:true}));
  await p.keyboard.press('Enter');
  const panel=cabinet.getByRole('region',{name:'Marketplace'});
  await panel.waitFor();
  const bounds=await panel.evaluate(el=>{const r=el.getBoundingClientRect();return {top:r.top,bottom:r.bottom,viewport:innerHeight,focused:document.activeElement===el};});
  assert.equal(bounds.focused,true);
  assert(bounds.top>=0&&bounds.bottom<=bounds.viewport,JSON.stringify({viewport,bounds}));
  await p.keyboard.press('Escape');
  assert.equal(await panel.count(),0);
  assert.equal(await push.evaluate(el=>el===document.activeElement),true);
  assert.equal(await push.getAttribute('aria-expanded'),'false');
  console.log('PASS Home: visible panel and keyboard return focus at '+viewport.width+'×'+viewport.height);
  await context.close();
 }
}finally{await browser.close();}
