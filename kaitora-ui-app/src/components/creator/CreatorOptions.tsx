import { useEffect, useState, type CSSProperties } from 'react';
import { HeroSignature } from '../HeroSignature';
import './atelierOptions.css';
import { KaitoraSlider } from '../KaitoraSlider';
import { EYE_COLOR_SWATCHES } from '../../data/gameData';
import { original, sameLook, type Appearance } from './appearance';
import { menus } from './CreatorWheel';
import { sfx } from '../../audio/sfx';
import { ayameColors } from './ayamePalette';

const palette = ['','#292033','#694334','#AA3E3C','#DC854E','#F6D58F','#FFF4D9','#8EBFB4','#297978','#486CB1','#884781','#D37692'];
const ayameColorNames = ['Màu gốc','Đen tím','Nâu hạt dẻ','Đỏ son','Cam đồng','Vàng mật ong','Trắng ngà','Xanh ngọc nhạt','Xanh ngọc đậm','Xanh lam','Tím mận','Hồng đào','Vàng hồng'];
const lipTones = ['', '#963842','#d75964','#f29486','#a65168','#69335c','#71302d','#d9825b','#ea657b','#b8757d','#594368','#3f2938'];
const presets = [
  ['Nguyên bản','','',''],['Tuyết lam','#c1d8ef','#295e8d','#61cbda'],
  ['Chu tước','#722635','#a52f28','#ffb234'],['Bích ngọc','#17383f','#186350','#45d6b5'],
] as const;
function preset(id:string, i:number): Appearance {
  const base=original(id);
  if (i===0) return base;
  const [,hairColor,outfitColor,irisColor]=presets[i];
  return {...base,hairColor,outfitColor,irisColor,eyeStyle:i,trimStyle:i===3?2:1,outfitStyle:i===2?1:2,hairStyle:i===3?0:i};
}

type Props = { id:string; name:string; view:string; value:Appearance; change:(v:Partial<Appearance>)=>void };
export function CreatorOptions({id,name,view,value:v,change}:Props) {
  const ayameNewHair=id==='ayame'&&(v.hairStyle===1||v.hairStyle===2);
  const [notice,setNotice]=useState('');
  useEffect(()=>()=>{ if (view==='voice') window.speechSynthesis?.cancel(); },[view]);
  const title=menus.flatMap(m=>[m,...m.children]).find(entry=>entry.id===view)?.label;
  const slider=(key:keyof Appearance,label:string)=><div className="atelier-slider">
    <label>
    <span>{label}<b aria-hidden="true">{v[key]}</b></span>
    <KaitoraSlider value={Number(v[key])} onChange={n=>change({[key]:n})}/>
    </label>
  </div>;
  const colors=(key:'irisColor'|'hairColor'|'lipColor'|'outfitColor'|'trimColor',label:string)=>{
    const ayameHair=key==='hairColor'&&ayameNewHair;
    const list=key==='irisColor'?EYE_COLOR_SWATCHES:key==='lipColor'?lipTones:ayameHair?ayameColors:palette;
    const current=v[key].toLowerCase();
    return <div className="atelier-colors">
      <h3>{label}{ayameHair&&<button type="button" className="atelier-restore" title="Màu gốc" aria-label="Màu gốc" aria-pressed={!current} onClick={()=>change({hairColor:''})}>↺</button>}<label className="atelier-picker" title="Pha màu riêng" style={{backgroundColor:current||'#633621'}}>
        <img src="/assets/icons/icon_creator_eyedropper.png" alt=""/>
        <input aria-label={'Pha màu riêng · '+label} type="color" value={current||'#b37356'} onChange={e=>change({[key]:e.target.value})}/>
      </label></h3>
      <div className="atelier-swatches" role="group" aria-label={label}>{list.map((c,i)=>ayameHair&&!c?null:<button key={c} type="button" title={ayameHair||list===palette?ayameColorNames[i]:c||'Màu gốc'} style={{backgroundColor:c}}
        aria-label={ayameHair||list===palette?ayameColorNames[i]:c||'Màu gốc'} aria-pressed={current===c.toLowerCase()} onClick={()=>change({[key]:c})}>{!c?'↺':''}</button>)}</div>
    </div>;
  };
  const choices=(key:'hairStyle'|'outfitStyle'|'trimStyle'|'eyeStyle'|'voice',label:string,labels:string[])=><>
    <h3>{label}</h3>
    <div className="atelier-variants" role="group" aria-label={label} data-style={key}>
      {labels.map((text,i)=><button key={text} type="button" aria-label={text} aria-pressed={v[key]===i}
        onClick={()=>change({[key]:i,...(key==='trimStyle'?{trimColor:''}:key==='outfitStyle'?{outfitColor:''}:{})})}>
        <span className="atelier-tile">
        {key==='hairStyle'?<img className="atelier-hair-preview" src={`/assets/atelier/hair/${id}-${i}.png`} alt=""/>:key==='outfitStyle'||key==='trimStyle'?<span className="atelier-sample">{i===0?<img src={'/assets/icons/icon_creator_reset.png'} alt=""/>:<img src={'/assets/atelier/'+(key==='trimStyle'?['','ruby','jade']:['','phoenix','moon'])[i]+'.png'} alt=""/>}</span>:key==='eyeStyle'?<img src={'/assets/characters_maps/creator_eye_style_'+(i+1)+'.png'} alt=""/>:
          <span className="atelier-example" style={{'--tone': [v.hairColor||'#f5d098','#e6b465','#66bfaf'][i]} as CSSProperties}>
            <img src="/assets/icons/icon_creator_voice.png" alt=""/>
          </span>}
        </span>
        <span className="atelier-tile-name">{text}</span></button>)}
    </div></>;
  function speak(){
    if (!window.speechSynthesis) {setNotice('Trình duyệt này chưa hỗ trợ phát giọng mẫu.');return;}
    const synth=window.speechSynthesis;
    const voice=synth.getVoices().find(o=>o.lang.toLowerCase().startsWith('vi')&&o.localService);
    if(!voice){setNotice('Cần có giọng đọc tiếng Việt trên thiết bị để nghe thử.');return;}
    synth.cancel();
    const utterance=new SpeechSynthesisUtterance('Ta là '+name+'. Cùng lên đường thôi!');
    utterance.voice=voice; utterance.lang='vi-VN'; utterance.rate=[1,.85,1.15][v.voice];
    utterance.pitch=(.65+v.pitch*.007)*[1,.81,1.2][v.voice];
    utterance.volume=sfx.muted?0:sfx.masterVolume*sfx.sfxVolume;
    utterance.onerror=()=>setNotice('Không phát được giọng mẫu trên thiết bị này.');
    setNotice('');synth.speak(utterance);
  }
  return <>
    <div className="atelier-heading">
      <HeroSignature id={id} name={name}/>
      <h3 key={view} aria-live="polite">{title}</h3>
    </div>
    <div key={view} className="atelier-controls" data-view={view}>
      {view==='eye'&&<>{choices('eyeStyle','Kiểu mắt',['Tự nhiên','Mắt dọc','Tinh tú','Hào quang'])}
        {colors('irisColor','Màu đồng tử')}{slider('brightness','Độ sáng')}{slider('saturation','Độ bão hòa')}{slider('irisSize','Kích thước')}</>}
      {view==='brow'&&<>{slider('browHeight','Độ cao')}{slider('browTilt','Độ nghiêng')}</>}
      {view==='nose'&&<>{slider('noseWidth','Độ rộng')}{slider('noseHeight','Độ cao')}</>}
      {view==='lips'&&<>{colors('lipColor','Màu môi')}{slider('lipWidth','Độ rộng')}{slider('lipFullness','Độ đầy')}</>}
      {view==='style'&&<>{choices('hairStyle','Dáng tóc',id==='ayame'?['Nguyên bản','Xõa tết','Búi cao']:['Nguyên bản','Buộc cao','Mái lệch'])}{v.hairStyle!==0&&!ayameNewHair&&slider('hairLength','Độ dài tóc')}{colors('hairColor','Màu tóc')}</>}
      {view==='color'&&<>{colors('hairColor','Màu tóc')}{v.hairStyle!==0&&!ayameNewHair&&slider('hairLength','Độ dài tóc')}</>}
      {view==='outfit'&&<>{choices('outfitStyle','Gấm thêu',['Nguyên bản','Xích Phượng','Nguyệt Hải'])}{colors('outfitColor','Màu vải')}</>}
      {view==='trim'&&<>{choices('trimStyle','Ngọc bội',['Nguyên bản','Hồng Loan','Song Ngư'])}{colors('trimColor','Màu phụ kiện')}</>}
      {view==='voice'&&<>{choices('voice','Chất giọng',['Tự nhiên','Trầm tĩnh','Tươi sáng'])}{slider('pitch','Cao độ')}
        <button className="atelier-speak" onClick={speak}><span aria-hidden="true">▷</span> Nghe thử</button><p role="status">{notice}</p></>}
      {view==='preset'&&<div className="atelier-looks">{presets.map(([label,hair,cloth,eye],i)=>{
        const look=preset(id,i);
        return <button key={label} aria-pressed={sameLook(v,look,true)} onClick={()=>change({...look,voice:v.voice,pitch:v.pitch})}>
          {label}<span>{[hair||'#f1dfaf',cloth||'#854c2a',eye||original(id).irisColor].map(c=><i key={c} style={{backgroundColor:c}}/>)}</span>
        </button>;
      })}</div>}
    </div>
  </>;
}
