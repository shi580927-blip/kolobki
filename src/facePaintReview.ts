import * as T from 'three';
import {SketchFace} from './face/SketchFace';
import {SkinSample} from './skin/SkinSample';
import {defaultDesign} from './skin/SkinDesign';
import {HeadDecor} from './game/HeadDecor';
import {keepPaintOffFace} from './cosmetics/FacePaintLayers';
/** Isolated visual regression studio: no game state or player storage. */
export async function startFacePaintReview(){
 const renderer=new T.WebGLRenderer({stencil:true,alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(512,512);renderer.toneMapping=T.NeutralToneMapping;document.body.replaceChildren(renderer.domElement);
 const scene=new T.Scene();scene.add(new T.HemisphereLight('#fff8ed','#6c8088',1.8));const light=new T.DirectionalLight('#fff4e1',2.4);light.position.set(-3,4,6);scene.add(light);
 const camera=new T.PerspectiveCamera(38,1,.1,20);camera.position.set(0,.1,4.4);camera.lookAt(0,0,0);
 const root=new T.Group();scene.add(root);const body=new SkinSample(new T.Texture());body.face.visible=false;body.apply({...defaultDesign,base:'#ffbd8b',accent:'#d58b63',pattern:'hearts',scale:.5,density:.18});root.add(body);
 const face=new SketchFace();root.add(face);const mark=new HeadDecor(4321,'#ffbd8b',{head:'none',mark:'bolt'});root.add(mark);
 const forceMaterial=new T.MeshBasicMaterial({color:'#ef1648',transparent:true,opacity:1,depthWrite:false});keepPaintOffFace(forceMaterial);const forcePaint=new T.Mesh(new T.SphereGeometry(1.075,64,48),forceMaterial);root.add(forcePaint);
 await new Promise<void>(resolve=>{const im=new Image();im.onload=()=>resolve();im.onerror=()=>resolve();im.src=import.meta.env.BASE_URL+'assets/paint/bolt.svg';});
 const pixels=()=>{const out=new Uint8Array(512*512*4),gl=renderer.getContext();gl.readPixels(0,0,512,512,gl.RGBA,gl.UNSIGNED_BYTE,out);return out;};
 function review(options:{pose?:string;blink?:number;angle?:number;brow?:SketchFace['browStyle'];liner?:boolean;lashes?:boolean;mark?:boolean}){
  const {pose='neutral',blink=0,angle=0,brow='classic',liner=false,lashes=false}=options;root.rotation.y=angle;face.browStyle=brow;face.eyeMakeup.liner=false;face.eyeMakeup.lashes=false;for(let i=0;i<70;i++)face.updatePose(.02,pose,blink,false,'#ffbd8b',true);
  forcePaint.visible=false;mark.visible=false;renderer.render(scene,camera);const naked=pixels();
  face.eyeMakeup.liner=liner;face.eyeMakeup.lashes=lashes;face.updatePose(0,pose,blink,false,'#ffbd8b',true);renderer.render(scene,camera);const base=pixels();let darkened=0,left=0,right=0;
  for(let i=0;i<base.length;i+=4)if(base[i+3]>250&&naked[i]+naked[i+1]+naked[i+2]-base[i]-base[i+1]-base[i+2]>100&&Math.max(base[i],base[i+1],base[i+2])<130){darkened++;if((i/4)%512<256)left++;else right++;}
  const saved:{mesh:T.Mesh;material:T.Material|T.Material[]}[]=[];
  root.traverse(o=>{if(o instanceof T.Mesh&&o!==forcePaint&&!mark.getObjectById(o.id)){saved.push({mesh:o,material:o.material});const mat=Array.isArray(o.material)?o.material[0]:o.material;o.material=new T.MeshBasicMaterial({color:mat.stencilWrite&&mat.stencilRef===1?'#ffffff':'#000000',side:T.DoubleSide,toneMapped:false});}});
  renderer.render(scene,camera);const mask=pixels();for(const {mesh,material}of saved){(mesh.material as T.Material).dispose();mesh.material=material;}
  forcePaint.visible=true;renderer.render(scene,camera);const painted=pixels();let protectedPixels=0,leaks=0,changedBody=0;
  for(let i=0;i<base.length;i+=4){if(mask[i]===255&&mask[i+1]===255&&mask[i+2]===255&&mask[i+3]>250){protectedPixels++;if(Math.max(Math.abs(base[i]-painted[i]),Math.abs(base[i+1]-painted[i+1]),Math.abs(base[i+2]-painted[i+2]))>2)leaks++;}else if(Math.abs(base[i]-painted[i])+Math.abs(base[i+1]-painted[i+1])+Math.abs(base[i+2]-painted[i+2])>100)changedBody++;}
  const backCentre=Array.from(painted.slice((256*512+256)*4,(256*512+256)*4+4));forcePaint.visible=false;mark.visible=!!options.mark;renderer.render(scene,camera);
  return {stencil:renderer.getContext().getContextAttributes()?.stencil,protectedPixels,leaks,changedBody,darkened,left,right,backCentre,png:renderer.domElement.toDataURL('image/png')};
 }
 Object.assign(window,{__FACE_PAINT_REVIEW__:{review}});
}
