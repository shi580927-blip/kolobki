import test from 'node:test';
import assert from 'node:assert/strict';
import {CATALOGUE_IDS,catalogueRecipe,isolatedCatalogueProduct} from '../src/game/CatalogueArt';
import {GOODS} from '../src/game/Wardrobe';
import {defaultDesign,validateDesign} from '../src/skin/SkinDesign';
test('catalogue covers every real item with varied valid native appearances',()=>{
 assert.equal(new Set(CATALOGUE_IDS).size,CATALOGUE_IDS.length);
 for(const item of GOODS)assert.ok(CATALOGUE_IDS.includes(item.id));
 const colours=new Set<string>(),expressions=new Set<string>();
 for(const id of CATALOGUE_IDS){const r=catalogueRecipe(id);colours.add(r.base);expressions.add(r.pose);const design={...defaultDesign,base:r.base,accent:r.accent,pattern:r.pattern};assert.deepEqual(validateDesign(design),design);}
 assert.ok(colours.size>=9);assert.ok(expressions.size>=4);
});

test('all equipment slots show the product alone in shop and a mannequin only in fitting',()=>{
 for(const item of GOODS){assert.equal(isolatedCatalogueProduct(item.id,'look'),false);assert.equal(isolatedCatalogueProduct(item.id,'product'),['headwear','glasses','masks','accessories'].includes(item.category));}
});
