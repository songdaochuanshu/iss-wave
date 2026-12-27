<template>
  <svg class="station" viewBox="-192 -108 384 216" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="metal" x2="0" y2="1">
        <stop stop-color="#ffdfad"/>
        <stop offset=".19" stop-color="#fff9ec"/>
        <stop offset=".4" stop-color="#b9c9dc"/>
        <stop offset=".72" stop-color="#4f6078"/>
        <stop offset="1" stop-color="#192a44"/>
      </linearGradient>
      <linearGradient id="cell" x2=".4" y2="1">
        <stop stop-color="#a97c60"/>
        <stop offset=".2" stop-color="#425474"/>
        <stop offset=".6" stop-color="#24385a"/>
        <stop offset="1" stop-color="#142139"/>
      </linearGradient>
      <pattern id="grid" width="6" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 4V0H6" fill="none" stroke="#bed5eb" stroke-width=".55"/>
      </pattern>
      <pattern id="truss" width="12" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 8 6 0l6 8M0 0l12 8" fill="none" stroke="#c6d1dd" stroke-width="1"/>
      </pattern>
      <g id="array">
        <path fill="url(#cell)" stroke="#eab17e" d="M-19-76h38v67h-38zM-19 9h38v67h-38z"/>
        <path fill="url(#grid)" d="M-19-76h38v67h-38zM-19 9h38v67h-38z"/>
        <path stroke="#192338" stroke-width="3" d="M0-76V76"/>
        <path stroke="#eccda0" stroke-width="1" d="M0-76V76M-19-42h38M-19 42h38"/>
        <path fill="url(#metal)" d="M-7-9H7V9H-7z"/>
      </g>
      <g id="wing">
        <use href="#array" x="87"/>
        <use href="#array" x="134"/>
        <g transform="translate(48 0)">
          <path fill="url(#metal)" d="M-10-42H9v84h-19z"/>
          <path stroke="#263852" stroke-width="1.5" d="M-10-31H9M-10-21H9M-10-11H9M-10 11H9M-10 21H9M-10 31H9"/>
        </g>
        <path fill="#47536a" stroke="#cdd2cc" d="M0-5h158V5H0z"/>
        <path fill="url(#truss)" d="M0-4h158v8H0z"/>
        <path fill="url(#metal)" d="M55-7h15V7H55zM104-6h12V6h-12z"/>
      </g>
      <g id="module">
        <rect x="-18" y="-8" width="36" height="16" rx="5" fill="url(#metal)"/>
        <path stroke="#18283c" stroke-width="2" d="M-12-8V8M12-8V8"/>
        <path stroke="#d2dfea" d="M-9-8V8M8-8V8"/>
        <path stroke="#344865" stroke-width="3" d="M-4-1h7"/>
      </g>
    </defs>
    <g transform="rotate(-12) skewX(18) scale(1 .86)">
      <use href="#wing"/><use href="#wing" transform="scale(-1 1)"/>
      <path d="M-31-48h62v16h-62zM-4-66h8v132h-8z" fill="url(#metal)"/>
      <path d="M-25-48v16M25-48v16" stroke="#263953" stroke-width="6"/>
      <g transform="rotate(90)">
        <use href="#module" x="-39"/><use href="#module" x="-5"/><use href="#module" x="27"/>
        <path d="M41-6h15l5 4v4l-5 4H41z" fill="url(#metal)"/>
      </g>
      <use href="#module" x="-17" y="14"/><use href="#module" x="17" y="14"/>
      <path d="m17 11 8-32 21-9" stroke="#ddd7c6" stroke-width="2.5" fill="none"/>
      <circle cx="25" cy="-21" r="3" fill="#777f89"/>
      <circle cx="-8" cy="15" r="4" fill="#1e344e" stroke="#f2ece3"/>
    </g>
  </svg>
</template>
