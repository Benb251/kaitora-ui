import { useId } from 'react';

// Brush lettering in the 189-unit coordinate system of the flattened name in ui ux 1.psd.
// Advance and silhouette for the letters in the three other names.
const strokes: Record<string, [number, string]> = {
  A: [130, 'M0 175Q31 170 59 121L43 124 36 100Q41 111 68 102L82 69Q61 75 48 40Q65 54 105 31L112 0 119 6Q129 4 139 16Q155 11 163 22Q148 15 138 27L116 86 129 78 111 101 92 189 89 185 97 109 79 117Q36 179 0 175ZM82 97L101 90 108 59Z'],
  K: [101, 'M-17 170Q6 161 24 99L32 35Q33 19 21 12Q52 13 57 29L40 88Q78 48 88 20L88 6Q110 20 104 36Q97 55 49 92Q67 140 104 166L122 169Q85 178 62 151L31 111 15 164 9 161Z'],
  Y: [91, 'M-6 37Q6 18 1 6Q20 12 21 27L38 83Q86 37 81 1Q111 13 101 38Q96 50 51 95Q32 170 -18 184Q0 173 25 103Q6 92 -6 37Z'],
  a: [58, 'M47 71L52 62 63 73Q47 123 57 144Q40 140 38 117L15 150Q-3 142 3 114Q10 80 37 68ZM18 128Q38 102 40 81Q22 94 18 128Z'],
  y: [54, 'M6 65Q24 66 23 84L14 123Q43 89 45 61L57 74Q44 164 10 181L-9 184Q19 171 34 112L15 142Q-9 139 4 105Q15 76 6 65Z'],
  m: [81, 'M5 68Q28 71 23 91L45 67Q58 73 51 101L73 69Q92 80 79 109L76 147Q59 137 66 95L43 144 34 135 39 95 10 146 1 138Q13 83 5 68Z'],
  e: [45, 'M14 118Q13 148 44 115Q29 145 14 148Q-5 141 0 112Q9 75 29 66Q67 80 14 118ZM16 107Q35 90 31 78Q22 85 16 107Z'],
  u: [56, 'M3 66Q23 70 19 86L13 127Q39 99 43 65L56 77Q41 136 51 148Q34 141 34 117L12 146Q-5 141 0 121Q12 74 3 66Z'],
  k: [54, 'M-2 28Q23 37 23 55L12 102Q35 83 36 51Q75 73 25 111Q48 158 70 160Q43 171 10 120L1 159Q-6 151 1 89Q11 37 -2 28Z'],
  i: [33, 'M7 63Q21 61 14 42Q25 42 37 56Q24 68 7 63ZM2 77Q26 79 23 98L13 139 25 126 10 149Q-5 145 2 115Q11 83 2 77Z'],
  n: [55, 'M3 68Q22 65 20 92L45 66Q60 71 52 99L47 151Q29 139 39 92L9 147 0 139Q11 82 3 68Z'],
  g: [56, 'M47 66L58 75Q44 172 8 183L-14 179Q19 174 35 116L12 146Q-8 138 3 108Q16 64 40 71ZM15 125Q36 99 39 81Q23 89 15 125Z'],
  t: [43, 'M16 36Q37 45 34 54L29 74 54 69 42 81 26 86 14 132 32 116 10 149Q-5 138 2 113L8 88Q-3 92 -8 75L12 76Q21 44 16 36Z'],
  s: [45, 'M43 80Q40 84 29 87L33 78Q6 88 33 109Q53 125 18 146Q0 156 -5 132L7 120 8 139Q31 130 14 112Q-7 91 26 66Q41 66 43 80Z'],
  r: [47, 'M-1 77Q13 71 10 59Q27 66 22 95L41 63Q53 88 45 109L33 95Q11 126 11 149Q-3 142 2 113Q11 79 -1 77Z'],
};

export function HeroSignature({ id, name }: { id: string; name: string }) {
  const uid = useId();
  if (id === 'akihiro') return <h2 className="original-signature">{name}</h2>;
  if (![...name].every(char => strokes[char])) return <h2>{name}</h2>;
  let width = 22;
  const letters = [...name].map((char, index) => {
    const [advance, path] = strokes[char];
    const x = width;
    width += advance;
    return <path key={index} transform={`translate(${x} 0)`} d={path} />;
  });
  return (
    <h2 className="brush-signature" aria-label={name}>
      <svg aria-hidden="true" width={Math.min(362, (width+5)*.75)} height="136" viewBox={`0 0 ${width+5} 189`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={uid+'ink'} gradientUnits="userSpaceOnUse" x2={width} y2="125">
            <stop stopColor="#303778"/><stop offset=".48" stopColor="#405c9d"/><stop offset="1" stopColor="#589f92"/>
          </linearGradient>
          <filter id={uid+'grain'}><feTurbulence baseFrequency=".48" numOctaves="2" result="paper"/>
            <feDisplacementMap in="SourceGraphic" in2="paper" scale="1.4" xChannelSelector="R" yChannelSelector="G"/>
          </filter>
        </defs>
        <mask id={uid+'letters'}>
          <g fillRule="evenodd" fill="white" filter={'url(#'+uid+'grain)'}>{letters}</g>
        </mask>
        <rect width="100%" height="100%" fill={'url(#'+uid+'ink)'} mask={'url(#'+uid+'letters)'} />
      </svg>
    </h2>
  );
}
