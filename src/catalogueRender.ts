import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {SkinSample} from './skin/SkinSample';
import {defaultDesign} from './skin/SkinDesign';
import {SketchFace} from './face/SketchFace';
import {HeadDecor} from './game/HeadDecor';
import {BodyDecoration} from './cosmetics/BodyDecoration';
import {GOODS,readOutfit,surfaceDesign} from './game/Wardrobe';
import {CATALOGUE_IDS,catalogueRecipe,isolatedCatalogueProduct,type CatalogueMode} from './game/CatalogueArt';
/** Build-only image studio. No player saves, game physics or animation loop. */
export async function startCatalogueRender(){
 const renderer=new T.WebGLRenderer({stencil:true,alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(512,512);renderer.setClearColor(0,0);renderer.toneMapping=T.NeutralToneMapping;
 document.body.replaceChildren(renderer.domElement);
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();
 const scene=new T.Scene();scene.add(new T.HemisphereLight('#f0f7ff','#647a82',1.8));const light=new T.DirectionalLight('#fff1dd',2.4);light.position.set(-3,4,6);scene.add(light);
 const camera=new T.OrthographicCamera(-1.5,1.5,1.5,-1.5,.1,30);camera.position.set(0,0,8);camera.lookAt(0,0,0);
 let busy=false;T.DefaultLoadingManager.onStart=()=>{busy=true;};T.DefaultLoadingManager.onLoad=()=>{busy=false;};
 async function render(id:string,mode:CatalogueMode){
  if(!CATALOGUE_IDS.includes(id))throw Error('Unknown product '+id);
  const model=new T.Group(),item=GOODS.find(g=>g.id===id),outfit=readOutfit(item?{[item.slot]:id}:null),recipe=catalogueRecipe(id);
  const decor=new HeadDecor(4321,recipe.base,outfit,environment);model.add(decor);
  const isolated=isolatedCatalogueProduct(id,mode);let body:SkinSample|undefined,face:SketchFace|undefined,skull:BodyDecoration|undefined;const makeup:BodyDecoration[]=[];
  if(!isolated){
   body=new SkinSample(new T.Texture(),'sly',environment);body.face.visible=false;body.apply(surfaceDesign({...defaultDesign,seed:3271+CATALOGUE_IDS.indexOf(id)*193,base:recipe.base,accent:recipe.accent,pattern:recipe.pattern,gloss:.72,scale:1.55,density:.30},outfit.surface));model.add(body);
   face=new SketchFace(environment);face.browStyle=recipe.brow;face.eyeMakeup.liner=id==='liner';face.eyeMakeup.lashes=id==='lashes';face.paintedLids=id==='skull';face.updatePose(0,recipe.pose,0,false,recipe.base,true);if(mode==='look'||item?.category!=='surfaces')model.add(face);
   if(id==='blush'||id==='freckles'){const layer=new BodyDecoration();layer.setTattoo({id,color:id==='blush'?'#ff8cad':'#965840',u:.25,v:.55,scale:id==='blush'?.27:.32,excludeFace:false});model.add(layer);makeup.push(layer);}
   if(id==='skull'){skull=new BodyDecoration();skull.setTattoo({id:'skull',color:'#ffffff',u:.25,v:.5,scale:1,excludeFace:false});skull.setPartialSkull(true);await skull.ready;model.add(skull);}
  }
  while(busy)await new Promise(r=>setTimeout(r,20));
  model.rotation.y=isolated?(['roundGlasses','ninja'].includes(id)?-.10:-.28):.05;scene.add(model);model.updateMatrixWorld(true);
  const box=new T.Box3();model.traverseVisible(o=>{if(o instanceof T.Mesh){o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld));}});
  const center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());model.position.sub(center);const span=Math.max(size.x,size.y)*1.13;
  camera.left=-span/2;camera.right=span/2;camera.top=span/2;camera.bottom=-span/2;camera.updateProjectionMatrix();renderer.render(scene,camera);
  const result=renderer.domElement.toDataURL('image/webp',.88);scene.remove(model);decor.dispose();makeup.forEach(layer=>layer.dispose());body?.dispose();skull?.dispose();face?.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
  return result;
 }
 Object.assign(window,{__CATALOGUE_ART__:{ids:CATALOGUE_IDS,recipes:Object.fromEntries(CATALOGUE_IDS.map(id=>[id,catalogueRecipe(id)])),render}});
}
