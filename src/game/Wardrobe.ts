import type {SkinDesign} from '../skin/SkinDesign';
export const SHOP_TABS=[['all','Все товары'],['surfaces','Поверхности'],['marks','Тату и рисунки'],['makeup','Макияж'],['headwear','Головные уборы'],['glasses','Очки'],['masks','Маски'],['accessories','Украшения']] as const;
export type ShopCategory=typeof SHOP_TABS[number][0];
export const GOODS = [
 {id:'stripes',slot:'mark',category:'marks',name:'Когтистые шрамы',price:3},
 {id:'star',slot:'mark',category:'marks',name:'Золотые звёзды',price:4},
 {id:'bolt',slot:'mark',category:'marks',name:'Рваная молния',price:5},
 {id:'helmet',slot:'head',category:'headwear',name:'Шипованный шлем',price:8},
 {id:'crown',slot:'head',category:'headwear',name:'Королевская корона',price:10},
 {id:'horns',slot:'head',category:'accessories',name:'Светлые рожки',price:6},
 {id:'cap',slot:'head',category:'headwear',name:'Кепка вперёд',price:7},
 {id:'roundGlasses',slot:'eyes',category:'glasses',name:'Круглые очки',price:6},
 {id:'goggles',slot:'eyes',category:'glasses',name:'Стимпанк-очки',price:9},
 {id:'catEars',slot:'head',category:'accessories',name:'Кошачьи ушки',price:7},
 {id:'headphones',slot:'audio',category:'accessories',name:'Наушники',price:10},
 {id:'viking',slot:'head',category:'headwear',name:'Шлем викинга',price:12},
 {id:'ninja',slot:'head',category:'masks',name:'Маска ниндзя',price:8},
 {id:'knight',slot:'head',category:'headwear',name:'Рыцарский шлем',price:12},
 {id:'surface-gloss',slot:'surface',category:'surfaces',name:'Лаковый блеск',price:8},
 {id:'surface-matte',slot:'surface',category:'surfaces',name:'Матовая поверхность',price:5},
 {id:'surface-scales',slot:'surface',category:'surfaces',name:'Чешуя',price:12},
 {id:'surface-segments',slot:'surface',category:'surfaces',name:'Сегменты',price:12},
 {id:'surface-plush',slot:'surface',category:'surfaces',name:'Короткий плюш',price:14},
 {id:'liner',slot:'liner',category:'makeup',name:'Дерзкие стрелки',price:4},
 {id:'blush',slot:'blush',category:'makeup',name:'Румянец',price:3},
 {id:'freckles',slot:'freckles',category:'makeup',name:'Веснушки',price:3},
 {id:'lashes',slot:'lashes',category:'makeup',name:'Мультяшные ресницы',price:4}
] as const;
export type Item=typeof GOODS[number];
export type Outfit={head:'none'|Extract<Item,{slot:'head'}>['id'];mark:'none'|Extract<Item,{slot:'mark'}>['id'];eyes?:'none'|Extract<Item,{slot:'eyes'}>['id'];audio?:'none'|'headphones';surface?:'none'|Extract<Item,{slot:'surface'}>['id'];liner?:'none'|'liner';blush?:'none'|'blush';freckles?:'none'|'freckles';lashes?:'none'|'lashes'};
export type OutfitSlot=keyof Outfit;
export const PREMIUM_IDS=new Set<string>(['crown','knight','surface-scales','surface-segments','surface-plush']);
export const SETS=[{id:'curious',name:'Любопытный меломан',items:['catEars','headphones','roundGlasses','star'],image:'catEars'},{id:'viking',name:'Северный характер',items:['viking','stripes','surface-segments'],image:'viking'}] as const;
export function goodsForCategory(category:ShopCategory){return GOODS.filter(g=>category==='all'||g.category===category);}
export function equipOutfit(outfit:Outfit,item:Item):Outfit {
 const next={...outfit,[item.slot]:item.id};
 // Closed helmets and face wraps reserve the face/ear clearance; an open cap may combine with glasses and headphones.
 if(item.id==='knight'||item.id==='ninja'){if(next.eyes)next.eyes='none';if(next.audio)next.audio='none';}
 if((item.slot==='eyes'||item.slot==='audio')&&(next.head==='knight'||next.head==='ninja'))next.head='none';
 if((item.id==='viking'||item.id==='helmet')&&next.audio)next.audio='none';
 if(item.slot==='audio'&&(next.head==='viking'||next.head==='helmet'))next.head='none';
 return next;
}
export function readOutfit(value:unknown):Outfit {
 let outfit:Outfit={head:'none',mark:'none'};
 if(!value||typeof value!=='object')return outfit;
 const saved=value as Record<string,unknown>;
 for(const item of GOODS)if(saved[item.slot]===item.id)outfit=equipOutfit(outfit,item);
 // Migrate old single-slot eyewear/headphones without losing their ownership.
 const legacy=GOODS.find(item=>item.id===saved.head&&item.slot!=='head');
 if(legacy)outfit=equipOutfit(outfit,legacy);
 return outfit;
}
export function surfaceDesign(native:SkinDesign,surface:Outfit['surface']):SkinDesign {
 if(!surface||surface==='none')return {...native};
 const clean={...native,growthCount:0};
 if(surface==='surface-gloss')return {...clean,surface:'smooth',gloss:.85};
 if(surface==='surface-matte')return {...clean,surface:'smooth',gloss:0};
 if(surface==='surface-scales')return {...clean,surface:'scales',gloss:0,relief:.045};
 if(surface==='surface-segments')return {...clean,surface:'segments',gloss:0,relief:.045};
 return {...clean,surface:'shaggy',gloss:0,furCount:24,furLength:.08};
}
export class Wardrobe {
 skull=false;coins=0;owned=new Set<string>();outfit:Outfit={head:'none',mark:'none'};
 private draft?:{outfit:Outfit;skull:boolean};
 get displayOutfit(){return this.draft?.outfit??this.outfit;}
 get displaySkull(){return this.draft?.skull??this.skull;}
 get fitting(){return !!this.draft;}
 get pending(){return GOODS.filter(item=>this.displayOutfit[item.slot]===item.id&&!this.owned.has(item.id));}
 get pendingPrice(){return this.pending.reduce((sum,item)=>sum+item.price,0);}
 constructor(){try{const data=JSON.parse(localStorage.getItem('sharobesy.wardrobe.v1')??'{}');
  this.skull=data.skull===true;
  if(Number.isSafeInteger(data.coins)&&data.coins>=0)this.coins=data.coins;
  for(const item of GOODS)if(Array.isArray(data.owned)&&data.owned.includes(item.id))this.owned.add(item.id);
  const saved=readOutfit(data.outfit);for(const item of GOODS)if(this.owned.has(item.id)&&saved[item.slot]===item.id)this.outfit=equipOutfit(this.outfit,item);
 }catch{/* Storage may be disabled. Keep session progress. */}}
 private save(){try{localStorage.setItem('sharobesy.wardrobe.v1',JSON.stringify({skull:this.skull,coins:this.coins,owned:[...this.owned],outfit:this.outfit}));}catch{/* Session-only storage. */}}
 setSkull(enabled:boolean){this.skull=enabled;this.save();}
 earn(){this.coins++;this.save();}
 begin(){this.draft??={outfit:{...this.outfit},skull:this.skull};}
 cancel(){this.draft=undefined;}
 tryItem(item:Item){this.begin();this.draft!.outfit=this.displayOutfit[item.slot]===item.id?{...this.displayOutfit,[item.slot]:'none'}:equipOutfit(this.displayOutfit,item);}
 trySkull(){this.begin();this.draft!.skull=!this.draft!.skull;}
 resetDraft(){this.begin();this.draft={outfit:{head:'none',mark:'none'},skull:false};}
 restoreSurface(){this.begin();this.draft!.outfit.surface='none';}
 apply(){if(!this.draft)return true;const price=this.pendingPrice;if(price>this.coins)return false;this.coins-=price;for(const item of this.pending)this.owned.add(item.id);this.outfit={...this.draft.outfit};this.skull=this.draft.skull;this.draft=undefined;this.save();return true;}
 choose(item:Item){this.cancel();this.tryItem(item);const ok=this.apply();if(!ok)this.cancel();}
}
