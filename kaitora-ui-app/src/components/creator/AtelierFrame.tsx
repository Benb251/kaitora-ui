import { useId } from 'react';

// The carved edge belongs to the stage, so it scales with the game HUD.
export function AtelierFrame() {
  const id = useId();
  return <svg className="atelier-frame" aria-hidden="true" viewBox="0 0 560 1080" fill="none">
    <defs>
      <linearGradient id={id+'gold'} x2="0.35" y2="1">
        <stop stopColor="#b77a37"/><stop offset=".18" stopColor="#ffe1a0"/>
        <stop offset=".4" stopColor="#a26a33"/><stop offset=".64" stopColor="#e7b860"/>
        <stop offset=".83" stopColor="#96602d"/><stop offset="1" stopColor="#f7d799"/>
      </linearGradient>
      <pattern id={id+'waves'} patternUnits="userSpaceOnUse" width="64" height="32">
        <path stroke="#edbd7a" strokeWidth="1.3" d="M0 32a32 32 0 0 1 64 0 M5 32a27 27 0 0 1 54 0 M10 32a22 22 0 0 1 44 0 M15 32a17 17 0 0 1 34 0 M20 32a12 12 0 0 1 24 0 M25 32a7 7 0 0 1 14 0"/>
      </pattern>
      <g id={id+'corner'} stroke="#ebbd74" strokeLinejoin="round">
        <path d="M19 97V56L56 19H99 M24 81V59L59 24H81"/>
        <path d="M19 45V19H45L19 45ZM25 32V25H32Z" fill="#a96234"/>
        <path d="M19 94l4 6-4 6-4-6zM94 19l6 4 6-4-6-4z" fill="#f8c675"/>
        <path d="M27 56l12-12 5 5 5-5-5-5 12-12" strokeWidth="2"/>
      </g>
    </defs>
    <path fill={'url(#'+id+'waves)'} opacity=".085" d="M12 0H560V150H12ZM12 932H560V1080H12Z"/>
    <path d="M6 0v1080M19 100V980M541 100v880M100 19H460M100 1061H460" stroke={'url(#'+id+'gold)'} strokeWidth="1.1"/>
    <path d="M23 104v872M537 104v872" stroke="#fcd386" opacity=".23"/>
    {['','translate(560) scale(-1 1)','translate(0 1080) scale(1 -1)','translate(560 1080) scale(-1)'].map(t=><use key={t} transform={t} href={'#'+id+'corner'}/>)}
    <g transform="translate(6 540)" stroke="#f7ca79">
      <path d="M0-108V108M0-58L20 0 0 58 -20 0Z" fill="#693621"/>
      <path d="M0-34L14 0 0 34 -14 0Z" fill="#ae6d2a"/>
      <path d="M0-22L9 0 0 22 -9 0Z" fill="#236064"/>
      <path d="M0-13L5 0 0 13 -5 0Z" fill="#84ded0"/>
      <path d="M0-99l4 7-4 7-4-7ZM0 99l4-7-4-7-4 7Z" fill="#ffd187"/>
    </g>
  </svg>;
}

export function SanctuaryLight({focus}: {focus:string}) {
  return <div className="atelier-light" aria-hidden="true">
    <div className="atelier-sun"><i/></div>
    <div key={focus} className="atelier-reveal" />
    {Array.from({length: 16}, (_,i) => <i key={i} style={{left:(i%2===0?26:78)+(i*7%15-7)+'%', top: (i*37%90+6)+'%', animationDelay: -i*1.37+'s', animationDuration: 5+i%6+'s'}}/>)}
  </div>;
}

export function ActionMark({compare=false}:{compare?:boolean}) {
  return <svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {compare ? <path d="M16 2V30M11 6H4V26H11M21 6H28V26H21M9 12l-4 4 4 4M23 12l4 4-4 4"/> : <path d="M4 14Q7 5 17 6C31 7 31 27 16 27Q10 27 7 23M4 5v9h9"/>}
  </svg>;
}
