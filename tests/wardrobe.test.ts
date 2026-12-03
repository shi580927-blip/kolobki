import test from 'node:test';
import assert from 'node:assert/strict';
import {Wardrobe,GOODS} from '../src/game/Wardrobe';
test('earned coins unlock independent slots and repeat equipment is free',()=>{
 const values=new Map<string,string>();
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
 try{
  const w=new Wardrobe(),paint=GOODS[0],helmet=GOODS[3];
  w.choose(paint);assert.equal(w.outfit.mark,'none');
  for(let i=0;i<paint.price+helmet.price;i++)w.earn();
  w.choose(paint);w.choose(helmet);assert.equal(w.coins,0);
  const saved=new Wardrobe();assert.deepEqual(saved.outfit,{mark:'stripes',head:'helmet'});
  saved.choose(paint);saved.choose(paint);assert.deepEqual(saved.outfit,w.outfit);assert.equal(saved.coins,0);
 }finally{Reflect.deleteProperty(globalThis,'localStorage');}
});

test('approved accessories and legacy purchases round-trip through the existing wardrobe',async()=>{
 const {atelierAccessories}=await import('../src/cosmetics/AtelierAccessories');
 const {readOutfit,SHOP_TABS,goodsForCategory}=await import('../src/game/Wardrobe');
 const values=new Map<string,string>();values.set('sharobesy.wardrobe.v1',JSON.stringify({coins:120,owned:['helmet','crown','horns','star'],outfit:{head:'horns',mark:'star'},skull:true}));
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
 try{
  let w=new Wardrobe();assert.deepEqual(w.outfit,{head:'horns',mark:'star'});assert.equal(w.skull,true);
  for(const id of Object.keys(atelierAccessories).filter(id=>id!=='none')){
   const item=GOODS.find(item=>item.id===id);assert.ok(item,id+' must be offered in game');const coins=w.coins,owned=w.owned.has(id);
   if(w.outfit[item.slot]===id)w.choose(item);w.choose(item);assert.equal(w.outfit[item.slot],id);assert.equal(w.outfit.mark,'star');assert.equal(w.coins,coins-(owned?0:item.price));
   assert.equal(readOutfit(w.outfit)[item.slot],id);w=new Wardrobe();assert.equal(w.outfit[item.slot],id);assert.equal(w.skull,true);
  }
  for(const id of ['helmet','crown','horns','star'])assert.ok(w.owned.has(id),'legacy ownership must survive');
  assert.deepEqual(readOutfit({head:'zorro',mark:'bad'}),{head:'none',mark:'none'});
  const categories=SHOP_TABS.filter(([id])=>id!=='all').flatMap(([id])=>goodsForCategory(id).map(g=>g.id));
  assert.equal(categories.length,GOODS.length);assert.equal(new Set(categories).size,GOODS.length,'each item has exactly one category');
  for(const [id]of SHOP_TABS)assert.ok(goodsForCategory(id).length>0);
 }finally{Reflect.deleteProperty(globalThis,'localStorage');}
});


test('fitting is transactional, cancels cleanly and only charges new items on apply',()=>{
 const values=new Map<string,string>();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
 try{
 const w=new Wardrobe(),cap=GOODS.find(g=>g.id==='cap')!,glasses=GOODS.find(g=>g.id==='roundGlasses')!,audio=GOODS.find(g=>g.id==='headphones')!,surface=GOODS.find(g=>g.id==='surface-gloss')!;
 for(let i=0;i<100;i++)w.earn();const before=values.get('sharobesy.wardrobe.v1');
 w.tryItem(cap);w.tryItem(glasses);w.tryItem(audio);w.tryItem(surface);
 assert.equal(w.outfit.head,'none');assert.equal(w.coins,100);assert.equal(values.get('sharobesy.wardrobe.v1'),before);
 assert.equal(w.displayOutfit.head,'cap');assert.equal(w.displayOutfit.eyes,'roundGlasses');assert.equal(w.displayOutfit.audio,'headphones');
 w.cancel();assert.equal(w.displayOutfit.head,'none');assert.equal(w.pendingPrice,0);
 for(const item of [cap,glasses,audio,surface])w.tryItem(item);const cost=w.pendingPrice;assert.equal(w.apply(),true);assert.equal(w.coins,100-cost);
 const restored=new Wardrobe();assert.deepEqual(restored.outfit,w.outfit);assert.ok(restored.owned.has(surface.id));
 restored.restoreSurface();assert.equal(restored.apply(),true);assert.ok(restored.owned.has(surface.id));restored.tryItem(surface);assert.equal(restored.pendingPrice,0);assert.equal(restored.apply(),true);
 const knight=GOODS.find(g=>g.id==='knight')!;restored.tryItem(knight);assert.equal(restored.displayOutfit.eyes,'none');assert.equal(restored.displayOutfit.audio,'none');restored.cancel();assert.equal(restored.outfit.eyes,'roundGlasses');
 const poor=new Wardrobe();poor.coins=0;poor.owned.clear();poor.tryItem(cap);assert.equal(poor.apply(),false);assert.equal(poor.outfit.head,w.outfit.head);assert.equal(poor.coins,0);
 }finally{Reflect.deleteProperty(globalThis,'localStorage');}
});

test('legacy single-slot eyewear migrates and independent makeup survives a reload',()=>{
 const values=new Map([['sharobesy.wardrobe.v1',JSON.stringify({coins:20,owned:['roundGlasses'],outfit:{head:'roundGlasses',mark:'none'}})]]);Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
 try{const w=new Wardrobe();assert.equal(w.outfit.eyes,'roundGlasses');assert.equal(w.outfit.head,'none');for(const id of ['liner','blush','freckles'])w.tryItem(GOODS.find(g=>g.id===id)!);assert.equal(w.apply(),true);const saved=new Wardrobe();assert.equal(saved.outfit.liner,'liner');assert.equal(saved.outfit.blush,'blush');assert.equal(saved.outfit.freckles,'freckles');assert.equal(saved.outfit.eyes,'roundGlasses');}finally{Reflect.deleteProperty(globalThis,'localStorage');}
});

test('surface cosmetics preserve native identity and can restore the exact initial design',async()=>{
 const {surfaceDesign}=await import('../src/game/Wardrobe'),{defaultDesign}=await import('../src/skin/SkinDesign');const native={...defaultDesign,seed:881,base:'#ff5533',accent:'#7722aa',pattern:'hearts' as const,surface:'segments' as const};
 for(const id of GOODS.filter(g=>g.slot==='surface').map(g=>g.id)){const result=surfaceDesign(native,id);assert.equal(result.seed,native.seed);assert.equal(result.base,native.base);assert.equal(result.accent,native.accent);assert.equal(result.pattern,native.pattern);}
 assert.deepEqual(surfaceDesign(native,'none'),native);assert.equal(native.surface,'segments');
});
