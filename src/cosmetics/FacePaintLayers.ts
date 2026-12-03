import * as T from 'three';
/** The visible eye/mouth meshes form the mask, so it follows poses, blink and perspective. */
export function protectFaceMaterial(material:T.Material){
 material.stencilWrite=true;material.stencilRef=1;material.stencilFunc=T.AlwaysStencilFunc;
 material.stencilFail=T.KeepStencilOp;material.stencilZFail=T.KeepStencilOp;material.stencilZPass=T.ReplaceStencilOp;
}
/** An opaque body clears masks left by a hidden/back-facing eye, regardless of sorting. */
export function resetBodyStencil(root:T.Object3D){root.traverse(o=>{if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){m.stencilWrite=true;m.stencilRef=0;m.stencilFunc=T.AlwaysStencilFunc;m.stencilFail=T.KeepStencilOp;m.stencilZFail=T.KeepStencilOp;m.stencilZPass=T.ReplaceStencilOp;}});}
export function keepPaintOffFace(material:T.Material){
 material.stencilWrite=true;material.stencilRef=1;material.stencilFunc=T.NotEqualStencilFunc;
 material.stencilFail=material.stencilZFail=material.stencilZPass=T.KeepStencilOp;
}
export function protectedFacePart(name:string){return /^(sclera|iris-edge|iris|pupil|glint|stun-spiral|eye-outline|eyeshadow|eyeliner|lash|sculpted-brow|brow-inner-cap|brow-outer-cap|lip-rim|mouth|mouth-upper-shadow|upper-tooth-|lower-tooth-|tongue|scar-closed-|closed-eye-)/.test(name);}
