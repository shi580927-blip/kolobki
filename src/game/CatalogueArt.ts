import {GOODS} from './Wardrobe';
import type {Pattern} from '../skin/SkinDesign';
export type CatalogueMode='product'|'look';
export const CATALOGUE_IDS=['none','skull',...GOODS.map(g=>g.id)];
const recipes:Record<string,{base:string;accent:string;pattern:Pattern;pose:string;brow:'classic'|'elegant'|'rounded'|'bold_short'}>={
 cap:{base:'#ef3353',accent:'#82132b',pattern:'none',pose:'sly',brow:'bold_short'},
 viking:{base:'#ffc331',accent:'#bd5e16',pattern:'tiger',pose:'smile',brow:'classic'},
 catEars:{base:'#bd64eb',accent:'#7437a8',pattern:'dots',pose:'smile',brow:'elegant'},
 horns:{base:'#93d929',accent:'#416c20',pattern:'none',pose:'angry',brow:'bold_short'},
 headphones:{base:'#26cec4',accent:'#138a9b',pattern:'none',pose:'smile',brow:'classic'},
 roundGlasses:{base:'#ffd44c',accent:'#d88825',pattern:'none',pose:'curious',brow:'rounded'},
 goggles:{base:'#ff9a30',accent:'#a84d1e',pattern:'tiger',pose:'sly',brow:'bold_short'},
 ninja:{base:'#4b88e9',accent:'#25468b',pattern:'none',pose:'angry',brow:'classic'},
 knight:{base:'#ee5269',accent:'#ab233c',pattern:'none',pose:'sly',brow:'bold_short'},
 helmet:{base:'#508be9',accent:'#203fa3',pattern:'none',pose:'angry',brow:'classic'},
 crown:{base:'#af63e5',accent:'#7338b0',pattern:'none',pose:'sly',brow:'classic'},
 stripes:{base:'#f14752',accent:'#9e1829',pattern:'none',pose:'angry',brow:'bold_short'},
 star:{base:'#894fe0',accent:'#44218c',pattern:'none',pose:'smile',brow:'elegant'},
 bolt:{base:'#279fdc',accent:'#186697',pattern:'none',pose:'sly',brow:'bold_short'},
 skull:{base:'#63cec7',accent:'#184e66',pattern:'tiger',pose:'sly',brow:'classic'},
 none:{base:'#26cec4',accent:'#138a9b',pattern:'none',pose:'smile',brow:'classic'}
};
export function catalogueRecipe(id:string){return recipes[id]??(id.startsWith('surface-')?{...recipes.none,base:'#24cbbd',accent:'#148e9a',pattern:'tiger' as Pattern}:id==='blush'||id==='freckles'||id==='liner'||id==='lashes'?{...recipes.none,base:'#ac70e3',accent:'#7143a7'}:recipes.none);}
export function catalogueImage(id:string,mode:CatalogueMode='product'){return import.meta.env.BASE_URL+'assets/catalogue/'+(CATALOGUE_IDS.includes(id)?id:'none')+'-'+mode+'.webp'+(['liner','lashes'].includes(id)?'?art=cat-fluffy-v1':'');}

/** Shop equipment art isolates the product; fitting art keeps its mannequin. */
export function isolatedCatalogueProduct(id:string,mode:CatalogueMode){const item=GOODS.find(g=>g.id===id);return mode==='product'&&!!item&&['head','eyes','audio'].includes(item.slot);}
