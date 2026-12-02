const {chromium}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:512,height:512}}),errors=[];page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route('http://game.local/**',route=>{const file=new URL(route.request().url()).pathname;return route.fulfill({path:path.join('dist',file==='/'?'index.html':file)});});
  await page.goto('http://game.local/?catalogue-render');await page.waitForFunction(()=>window.__CATALOGUE_ART__);
  const {ids,recipes}=await page.evaluate(()=>({ids:window.__CATALOGUE_ART__.ids,recipes:window.__CATALOGUE_ART__.recipes}));
  await fs.mkdir('dist/assets/catalogue',{recursive:true});let bytes=0;const images=[];
  for(const id of ids)for(const mode of ['product','look']){
   const data=await page.evaluate(async({id,mode})=>window.__CATALOGUE_ART__.render(id,mode),{id,mode});assert.ok(data.startsWith('data:image/webp;base64,'));
   const buffer=Buffer.from(data.split(',')[1],'base64');assert.ok(buffer.length>1500,id+' image is empty');assert.ok(buffer.length<150000,id+' exceeds the catalogue image budget');bytes+=buffer.length;
   await fs.writeFile('dist/assets/catalogue/'+id+'-'+mode+'.webp',buffer);images.push({id,mode,bytes:buffer.length});
  }
  assert.ok(new Set(Object.values(recipes).map(r=>r.base)).size>=9,'mannequins must have varied native colours');assert.deepEqual(errors,[]);
  await fs.writeFile('dist/assets/catalogue/manifest.json',JSON.stringify({version:1,width:512,height:512,bytes,images,recipes},null,2));
  console.log('Static catalogue:',images.length,'WebP pictures,',bytes,'bytes. No player configuration is read.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
