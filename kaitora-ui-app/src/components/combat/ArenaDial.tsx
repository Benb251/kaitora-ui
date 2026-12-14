/** Static courtyard cartography; marker positions mirror the combat HUD. */
export function ArenaDial() {
  return (
    <svg viewBox="0 0 180 180" width="100%" height="100%" role="img" aria-label="Bản đồ đấu trường: vị trí người chơi, thủ lĩnh và nhiệm vụ">
      <defs>
        <linearGradient id="arena-gold" x2=".8" y2="1">
          <stop stopColor="#fff0b9" /><stop offset=".3" stopColor="#ba8b43" />
          <stop offset=".55" stopColor="#f3d68b" /><stop offset="1" stopColor="#664423" />
        </linearGradient>
        <radialGradient id="arena-land">
          <stop stopColor="#516052" /><stop offset="1" stopColor="#162c2b" />
        </radialGradient>
        <linearGradient id="arena-water" x2="1" y2="1">
          <stop stopColor="#336c65" /><stop offset="1" stopColor="#163d3b" />
        </linearGradient>
        <pattern id="arena-tile" width="12" height="10" patternUnits="userSpaceOnUse">
          <rect width="12" height="10" fill="#afa88c" />
          <path d="M0 0H12V10H0Z" fill="none" stroke="#777d6c" strokeWidth=".7" />
          <path d="M1 2H10" stroke="#d1c5a0" strokeWidth=".6" />
        </pattern>
        <clipPath id="arena-disc"><circle cx="90" cy="90" r="74" /></clipPath>
        <g id="arena-blossom">
          <path d="M0 9L1-3M1 3L-5-1M1 0L6-5" stroke="#483a31" strokeWidth="2" />
          <path d="M-8 0Q-13-7-5-9Q-4-16 3-11Q12-12 12-5Q17 2 8 5Q4 11-1 6Q-11 8-8 0Z" fill="#985f70" stroke="#533e4c" />
          <path d="M-8-5Q-7-11-2-7Q1-13 5-8Q12-7 8-2Q3 0 0-3Q-5 1-8-5Z" fill="#cf9ca4" />
          <path d="M-4-7L-2-8M4-6L6-5M1 2L3 1" stroke="#edd0bc" strokeWidth="2" />
        </g>
      </defs>
      <circle cx="90" cy="90" r="88" fill="#101918" fillOpacity=".9" stroke="#0a100f" strokeWidth="3" />
      <g clipPath="url(#arena-disc)">
        <circle cx="90" cy="90" r="75" fill="url(#arena-land)" />
        {/* Enclosed pools flank the pale tiled processional court. */}
        <path d="M28 82H59V130H35L28 116ZM121 79H153V116L143 131H121Z" fill="url(#arena-water)" stroke="#8c9577" strokeWidth="2" />
        <path d="M34 91H50M40 98H54M33 115H49M128 90H145M132 105H149M126 120H138" stroke="#71a492" strokeWidth=".8" opacity=".6" />
        <path d="M69 40H111V66H122V115H109V172H71V115H58V66H69Z" fill="url(#arena-tile)" stroke="#d0c29c" strokeWidth="1.5" />
        <path d="M17 68H68M112 68H163M18 75H58M122 75H162" stroke="#b7ad8e" strokeWidth="4" />
        <path d="M73 118H107M73 122H107M73 126H107M73 130H107" stroke="#626e60" />
        <rect x="66" y="73" width="48" height="38" rx="2" fill="#b9b396" stroke="#747b66" />
        <path d="M72 79H108V105H72Z" fill="none" stroke="#d6cba7" />
        <circle cx="90" cy="92" r="13" fill="none" stroke="#8f997e" />
        {/* Curved roof silhouettes and gilded ridge tiles. */}
        <g strokeLinejoin="round">
          <path d="M59 28H121V44H59Z M24 46H48V62H24Z M132 46H156V62H132Z" fill="#111f20" opacity=".8" transform="translate(2 3)" />
          <path d="M55 25Q63 28 69 21H111Q117 28 125 25L119 40H61Z" fill="#526d67" stroke="#b8ab79" />
          <path d="M55 25H125M67 30H113M63 35H117M90 22V39" stroke="#263d3c" strokeWidth="1.5" />
          <path d="M65 24H115" stroke="#e0c786" strokeWidth="2" />
          <path d="M21 44Q28 48 31 42H42Q46 48 52 44L48 60H25Z M128 44Q134 48 138 42H149Q152 48 159 44L155 60H132Z" fill="#526d67" stroke="#b8ab79" />
          <path d="M25 51H49M26 56H48M132 51H156M133 56H155" stroke="#263d3c" />
        </g>
        <g fill="#596d55" stroke="#314b40"><ellipse cx="40" cy="137" rx="18" ry="10" /><ellipse cx="141" cy="139" rx="21" ry="12" /></g>
        <use href="#arena-blossom" x="40" y="126" /><use href="#arena-blossom" x="137" y="126" />
        <use href="#arena-blossom" transform="translate(53 43) scale(.8)" />
        <use href="#arena-blossom" transform="translate(128 39) scale(.85)" />
        <path d="M56 140L61 143M121 145L125 142M145 73L147 74" stroke="#dfb3ad" strokeWidth="2" />
      </g>
      {/* Recessed lacquer bezel with a second fine gold lip. */}
      <circle cx="90" cy="90" r="79" fill="none" stroke="#101c1c" strokeWidth="10" strokeOpacity=".88" />
      <circle cx="90" cy="90" r="85.5" fill="none" stroke="url(#arena-gold)" strokeWidth="2.5" />
      <circle cx="90" cy="90" r="74.5" fill="none" stroke="url(#arena-gold)" strokeWidth="1.4" />
      <circle cx="90" cy="90" r="80" fill="none" stroke="#d1ae69" strokeWidth="3" strokeDasharray=".7 6.28" opacity=".7" />
      <path d="M12 90H19M161 90H168M90 161V168" stroke="#e9cd8e" strokeWidth="1.5" />
      <path d="M27 30L31 34M149 146L153 150M27 150L31 146M149 34L153 30" stroke="#d5b47a" />
      <path d="M90 3L96 14L90 12L84 14Z" fill="url(#arena-gold)" stroke="#251f16" />
      <path d="M84 18H96V29L90 33L84 29Z" fill="#152322" stroke="#a58b56" strokeWidth=".7" />
      <text x="90" y="27" textAnchor="middle" fill="#f7e1a4" fontFamily="serif" fontSize="9" fontWeight="700">B</text>
      {/* Boss, quest, and forward-facing player retain their original positions. */}
      <g strokeLinejoin="round">
        <circle cx="90" cy="54" r="12" fill="#2f1518" fillOpacity=".65" />
        <path d="M90 43L98 54L90 65L82 54Z" fill="#b83232" stroke="#ffe0a0" strokeWidth="1.6" />
        <path d="M90 47L94 54L90 59L86 54Z" fill="#ff8065" />
        <path d="M90 49V54M90 57V58" stroke="#fff4d2" strokeWidth="1.5" />
        <circle cx="50" cy="66" r="8" fill="#132d28" stroke="#96d9bd" strokeWidth="1" />
        <path d="M50 60L55 66L50 72L45 66Z" fill="#63dfb1" stroke="#d8ffe4" strokeWidth=".8" />
        <circle cx="90" cy="92" r="12" fill="#172729" fillOpacity=".8" stroke="#f4d89a" strokeOpacity=".6" />
        <path d="M90 82L98 100L90 96L82 100Z" fill="#ffeab4" stroke="#172323" strokeWidth="2" />
        <path d="M90 85V94L85 97" fill="none" stroke="#c3964b" strokeWidth="1" />
      </g>
    </svg>
  );
}
