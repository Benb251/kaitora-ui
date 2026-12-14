import { ActionMark, AtelierFrame, SanctuaryLight } from '../components/creator/AtelierFrame';
import { useEffect, useState, useRef } from 'react';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { CreatorWheel } from '../components/creator/CreatorWheel';
import { CreatorOptions } from '../components/creator/CreatorOptions';
import { ModelView } from '../components/creator/ModelView';
import { original, sameLook, type Appearance } from '../components/creator/appearance';
import { useGame } from '../state/gameStore';
import { sfx } from '../audio/sfx';
import './creator.css';

export function CharacterCreatorScreen() {
  const {helpModal,selectedHero:{id,name},looks,applyAppearance,navigate}=useGame();
  const [saved]=useState(()=>looks[id]??original(id));
  const [value,setValue]=useState(saved);
  const [past,setPast]=useState<Appearance[]>([]);
  const [comparing,compare]=useState(false);
  const [ready,setReady]=useState(false);
  const [full,setFull]=useState(false);
  const [[category,sub],select]=useState(['face','eye']);
  const view=sub||category;
  const [leaving,setLeaving]=useState(false);
  const dirty=!sameLook(value,saved);
  const back=()=>navigate('character',false);
  const commit=()=>{applyAppearance(id,value); sfx.upgrade(); back();};
  const leave=()=>{if (dirty) setLeaving(true); else back();};
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||helpModal) return;
      e.stopImmediatePropagation(); if(leaving) setLeaving(false); else leave();
    };
    window.addEventListener('keydown',onKey,true);
    return ()=>window.removeEventListener('keydown',onKey,true);
  });
  const gesture = useRef<Appearance | null>(null);
  const change=(patch:Partial<Appearance>)=>{
    compare(false);
    const next={...value,...patch};
    if (sameLook(value,next)) return;
    // A continuous drag is a single undo step.
    if (!gesture.current || gesture.current === value) setPast(prev=>[...prev.slice(-39),value]);
    setValue(next);
  };
  const undo=()=>{if (past.length) {setValue(past[past.length-1]); setPast(p=>p.slice(0,-1));compare(false);}};
  return <div className="screen-root creator-screen" data-focus={view} data-dirty={dirty}>
    <img className="screen-bg" src="/assets/characters_maps/bg_creator_sanctuary.png" alt=""/>
    <ScreenHeader title="TÙY CHỈNH" showCurrencies={false} onBack={leave}
      helpTitle="TÙY CHỈNH DIỆN MẠO" helpBody="Kéo hoặc cuộn vòng trong để chọn nhóm, vòng ngoài để chọn chi tiết. Góc nhìn tự căn theo chi tiết đang chọn. Chọn Toàn thân để xem tổng thể, rồi chọn Cận cảnh để quay lại. Diện mạo được lưu riêng cho từng nhân vật trên trình duyệt này."/>
    <SanctuaryLight focus={full?'preset':view}/>
    <ModelView id={id} look={comparing?saved:value} view={full?'preset':view} onStatus={setReady}/>
    <CreatorWheel category={category} subCategory={sub} onSelect={(c,s)=>{select([c,s]);setFull(false);compare(false);sfx.click();}}/>
    <div className="atelier-tools" role="group" aria-label="Điều khiển nhân vật">
      <button onClick={()=>change(original(id))}><img src="/assets/icons/icon_creator_reset.png" alt=""/>Đặt lại</button>
      {view!=='preset'&&<button aria-pressed={full} onClick={()=>setFull(!full)}><img src="/assets/icons/icon_creator_lockview.png" alt=""/>{full?'Cận cảnh':'Toàn thân'}</button>}
    </div>
    {comparing&&<div className="atelier-camera" role="status">Bản đã lưu</div>}
    <aside className="atelier-panel" aria-label="Diện mạo" onPointerDownCapture={e=>{
      if (e.target instanceof HTMLInputElement && e.target.type === 'range') gesture.current=value;
    }} onPointerUpCapture={()=>{gesture.current=null;}} onPointerCancelCapture={()=>{gesture.current=null;}} onLostPointerCapture={()=>{gesture.current=null;}}>
      <AtelierFrame/>
      <CreatorOptions id={id} name={name} view={view} value={comparing?saved:value} change={change}/>
      <div className="atelier-commands">
        <button disabled={!past.length} onClick={undo}><ActionMark/>Hoàn tác</button>
        <button aria-pressed={comparing} disabled={!dirty} onClick={()=>compare(!comparing)}><ActionMark compare/>{comparing?'Xem thay đổi':'So sánh'}</button>
      </div>
      <GameButton variant="cta_primary" className="atelier-apply" onClick={commit} width={433} height={108} fontSize={30} disabled={!ready||comparing}>LƯU DIỆN MẠO</GameButton>
    </aside>
    {leaving&&<div className="atelier-dismiss" role="dialog" aria-modal="true" aria-label="Lưu diện mạo">
      <div><h2>Lưu thay đổi của {name}?</h2>
        <button onClick={back}>Bỏ thay đổi</button><button autoFocus onClick={()=>setLeaving(false)}>Chỉnh tiếp</button><button onClick={commit}>Lưu</button>
      </div></div>}
  </div>;
}
