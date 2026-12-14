const paths = {
  github:
    '<path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.8-.25.8-.56v-2.15c-3.25.7-3.93-1.37-3.93-1.37-.53-1.35-1.29-1.71-1.29-1.71-1.05-.73.08-.71.08-.71 1.17.08 1.78 1.2 1.78 1.2 1.04 1.78 2.72 1.27 3.39.97.1-.76.4-1.27.74-1.57-2.59-.3-5.3-1.3-5.3-5.74 0-1.27.45-2.31 1.2-3.12-.12-.29-.52-1.47.12-3.07 0 0 .98-.3 3.2 1.2a11.6 11.6 0 0 1 5.8 0c2.21-1.5 3.2-1.2 3.2-1.2.64 1.6.24 2.78.12 3.07.75.81 1.2 1.85 1.2 3.12 0 4.46-2.72 5.44-5.31 5.73.41.36.79 1.07.79 2.16v3.19c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z"/>',
  mark: '<path d="M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  arrow: '<path d="M3 11h15l-6-6 1.5-1.5L22 12l-8.5 8.5L12 19l6-6H3z"/>',
  external: '<path d="M6 4h14v14h-2V7.4L5.4 20 4 18.6 16.6 6H6z"/>',
  next: '<path d="M5 4l12 8-12 8zm12 0h2.7v16H17z"/>',
  prev: '<path d="M19 4L7 12l12 8zM7 4H4.3v16H7z"/>',
  play: '<path d="M6 4q0-2 2-1l13 8q1.7 1 0 2L8 21q-2 1-2-1z"/>',
  pause: '<path d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
  globe:
    '<g stroke="currentColor" stroke-width="1.65" fill="none"><circle cx="12" cy="12" r="9.6"/><ellipse cx="12" cy="12" rx="4.4" ry="9.6"/><path d="M2 12h20"/></g>',
  antenna:
    '<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14M8 8a6 6 0 0 0 0 8m8 0a6 6 0 0 0 0-8"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></g>',
  headphones:
    '<path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zm16 0h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  chevron:
    '<path d="M8.5 5.5 15 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};

export const icon = (name) =>
  `<svg aria-hidden="true" class="icon ${name}" viewBox="0 0 24 24" fill="currentColor">${paths[name]}</svg>`;
export const fm = `<svg class="fm" aria-hidden="true" viewBox="0 0 200 136" fill="currentColor">
<path d="M10 34Q35 21 88 20Q97 19 97 27Q98 33 85 33L52 37 40 65Q67 60 76 62Q84 69 68 72L36 78 22 117Q18 126 10 121Q4 117 9 105L19 81Q6 84 6 77Q5 72 25 68L37 39Q8 51 10 34Z"/>
<path d="M58 115Q80 55 100 25Q108 16 115 25Q117 29 113 46L109 80Q130 45 155 24Q168 10 174 22Q175 27 166 44Q144 90 144 109Q142 120 132 115Q124 110 130 92L146 49Q121 81 107 102Q101 110 95 104Q88 99 92 79L97 60Q82 86 70 117Q64 127 58 115Z"/>
<path d="M61 128Q99 114 157 120Q170 121 159 125Q119 124 66 132Z"/><path d="M174 3l-4 10m19 0-10 9m17 7-13 2" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>`;
