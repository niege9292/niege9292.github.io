'use strict';
const paths={
link:'<path d="m10 14 4-4m-5.5 6.5-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m1 7a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-1 1"/>',
studio:'<rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 10h18m-14-5 3 5m3-5 3 5"/>',
people:'<circle cx="9" cy="9" r="3.3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 6a3 3 0 0 1 0 6m1 2a5 5 0 0 1 4 5"/>',
calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m3 0h2"/>',
settings:'<path d="m9.4 3-.6 2.2-1.6.9-2.2-.6-2 3.5 1.6 1.6v1.9L3 14.2l2 3.4L7.2 17l1.6.9.6 2.2h4l.6-2.2 1.6-.9 2.2.6 2-3.4-1.6-1.7v-1.9L19.8 9l-2-3.5-2.2.6-1.6-.9-.6-2.2z"/><circle cx="11.4" cy="11.5" r="3"/>',
shuffle:'<path d="M3 6h2c4 0 5 3.5 8 8 1.8 2.8 3.5 4 6 4h2m-4-4 4 4-4 4M3 18h2c2.5 0 4.2-1.4 5.8-3.8M13 9.2C15 6.6 16.5 6 19 6h2m-4-4 4 4-4 4"/>',
frames:'<rect x="8" y="6" width="13" height="15" rx="2"/><path d="M16 3H5a2 2 0 0 0-2 2v12"/><circle cx="14.5" cy="11.5" r="2"/><path d="M11 17c1-2.6 6-2.6 7 0"/>',
pen:'<path d="m3 20 4.6-.8L20 6.8a1.7 1.7 0 0 0 0-2.5l-.8-.8a1.7 1.7 0 0 0-2.5 0L4.2 16zM15 5l4 4"/>',
bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7z"/>',chev:'<path d="m7 10 5 5 5-5"/>',rotate:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 8a7 7 0 0 1 11-2l3 4M4 14l3 4a7 7 0 0 0 11-2"/>',
sliders:'<path d="M3 7h9m4 0h5M3 17h4m5 0h9"/><circle cx="14" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
aperture:'<circle cx="12" cy="12" r="9.5"/><path d="m9 3 6 10m4-8-6 10m8-3H9m6 9L9 11m-4 8 6-10m-8 3h12"/>',
arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',layers:'<rect x="7" y="5" width="14" height="14" rx="2"/><path d="M3 9v9a4 4 0 0 0 4 4h9M10 15l3-4 3 3 2-1"/><circle cx="16" cy="9" r=".65"/>',
plus:'<path d="M12 5v14M5 12h14"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
spark:'<path d="m11 3 2.3 6.7L20 12l-6.7 2.3L11 21l-2.2-6.7L2 12l6.8-2.3zM19 2v5m-2.5-2.5h5"/>',
download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',more:'<circle fill="currentColor" cx="5" cy="12" r="1"/><circle fill="currentColor" cx="12" cy="12" r="1"/><circle fill="currentColor" cx="19" cy="12" r="1"/>',
star:'<path d="m12 3 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.9-5.4 2.9 1-6-4.3-4.2 6-.9z"/>',check:'<path d="m4 12 5 5 11-11"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',
copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/>',
upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="1.5"/><path d="m4 17 5-5 5 5 3-3 4 4"/>',film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16m10-16v16M3 9h4m10 0h4M3 15h4m10 0h4"/>',
external:'<path d="M14 3h7v7m0-7-11 11M11 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/>',trash:'<path d="M3 6h18m-15 0 1 15h10l1-15m-9 0 .6-3h4.8l.6 3M10 10v7m4-7v7"/>',chat:'<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 3V6a2 2 0 0 1 2-2z"/><path d="M7 9h10m-10 4h6"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',folder:'<path d="M3 8V6a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r=".7"/><circle cx="12" cy="12" r=".7"/><circle cx="16" cy="16" r=".7"/>',monitor:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-5 0h10"/>',note:'<path d="M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5"/>',crop:'<path d="M6 2v16h16M2 6h16v16"/>'
};
function ic(k){return '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[k]||'')+'</svg>'}
document.querySelectorAll('[data-i]').forEach(n=>n.outerHTML=ic(n.dataset.i));
