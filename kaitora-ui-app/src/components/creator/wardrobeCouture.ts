import * as T from 'three';
import { tailor } from './wardrobeGeometry';
import { createJewelry } from './wardrobeJewelry';
import type { WardrobeValues } from './wardrobe';

export async function loadCollection() {
  const loader = new T.TextureLoader();
  const maps = await Promise.all(['phoenix','moon','ruby','jade'].map(name=>loader.loadAsync('/assets/atelier/'+name+'.png')));
  for (const map of maps) {
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
  }
  return maps;
}
export function createCouture(root:T.Group,id:string,parts:T.Mesh[],clothes:T.Mesh[],maps:T.Texture[]) {
  const cuts=clothes.map(mesh=>tailor(mesh,root,id));
  const jewelry=createJewelry(root,id,parts,maps.slice(2));
  let previous=0;
  return (v:WardrobeValues)=>{
    jewelry(v.trimStyle,v.trimColor);
    if(previous === v.outfitStyle) return;
    previous=v.outfitStyle;
    for(const cut of cuts) cut(previous);
  };
}
