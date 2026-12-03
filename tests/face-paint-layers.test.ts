import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {SketchFace} from '../src/face/SketchFace';
import {keepPaintOffFace,resetBodyStencil} from '../src/cosmetics/FacePaintLayers';
import {HeadDecor} from '../src/game/HeadDecor';
import {GOODS,Wardrobe} from '../src/game/Wardrobe';
test('eyes, mouth and makeup protect their actual animated geometry; body paint cannot replace them',()=>{
 const face=new SketchFace();face.eyeMakeup.liner=true;face.eyeMakeup.lashes=true;
 for(const pose of ['neutral','angry','curious','smile'])for(const blink of [0,.5,1]){
  for(let i=0;i<50;i++)face.updatePose(.02,pose,blink,false,'#ffb88c',true);
  for(const name of ['sclera','iris','pupil','eye-outline','eyeliner','lash','mouth']){
   const meshes:T.Mesh[]=[];face.traverse(o=>{if(o instanceof T.Mesh&&o.name===name)meshes.push(o);});assert.ok(meshes.length);
   for(const mesh of meshes){const material=mesh.material as T.Material;assert.equal(material.stencilRef,1);assert.equal(material.stencilZPass,T.ReplaceStencilOp);const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++)assert.ok(Number.isFinite(p.getX(i))&&Number.isFinite(p.getY(i))&&Number.isFinite(p.getZ(i)),name+' geometry stays valid through blinking');}
  }
 }
 const decor=new HeadDecor(4321,'#ffb88c',{head:'none',mark:'bolt'}),paint=decor.getObjectByName('surface-paint') as T.Mesh;assert.equal((paint.material as T.Material).stencilFunc,T.NotEqualStencilFunc);assert.equal(paint.castShadow,false);
 const body=new T.Mesh(new T.SphereGeometry(1),new T.MeshStandardMaterial());resetBodyStencil(body);assert.equal(body.material.stencilRef,0);assert.equal(body.material.stencilZPass,T.ReplaceStencilOp);const ink=new T.MeshStandardMaterial();keepPaintOffFace(ink);assert.equal(ink.stencilZPass,T.KeepStencilOp);
 face.dispose();decor.dispose();body.geometry.dispose();body.material.dispose();ink.dispose();
});
test('lashes are independently acquired, combined with liner and restored without overwriting old cosmetics',()=>{
 const values=new Map<string,string>();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(k:string)=>values.get(k),setItem:(k:string,v:string)=>values.set(k,v)}});
 try{const w=new Wardrobe();for(let i=0;i<12;i++)w.earn();for(const id of ['liner','lashes','blush'])w.tryItem(GOODS.find(g=>g.id===id)!);assert.equal(w.apply(),true);const saved=new Wardrobe();assert.equal(saved.outfit.lashes,'lashes');assert.equal(saved.outfit.liner,'liner');assert.equal(saved.outfit.blush,'blush');saved.tryItem(GOODS.find(g=>g.id==='lashes')!);saved.apply();assert.equal(saved.outfit.liner,'liner');assert.ok(saved.owned.has('lashes'));}finally{Reflect.deleteProperty(globalThis,'localStorage');}
});

test('changing eyeliner or lashes redraws a paused face immediately, without a blink or time step',()=>{
 const face=new SketchFace();for(let i=0;i<80;i++)face.updatePose(.02,'sly',0,false,'#ffb88c',true);
 const visible=(name:string)=>{const a:T.Mesh[]=[];face.traverse(o=>{if(o instanceof T.Mesh&&o.name===name)a.push(o);});return a.every(m=>m.visible);};
 assert.equal(visible('eyeliner'),false);assert.equal(visible('lash'),false);
 face.eyeMakeup.liner=true;face.eyeMakeup.lashes=true;face.updatePose(0,'sly',0,false,'#ffb88c',true);assert.equal(visible('eyeliner'),true);assert.equal(visible('lash'),true);
 face.eyeMakeup.liner=false;face.eyeMakeup.lashes=false;face.updatePose(0,'sly',0,false,'#ffb88c',true);assert.equal(visible('eyeliner'),false);assert.equal(visible('lash'),false);face.dispose();
});
