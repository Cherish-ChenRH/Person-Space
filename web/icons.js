const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pic=n=>'/assets/'+n+'.webp';
const svgs={
 link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8"/>',
 external:'<path d="M14 4h6v6M20 4 9 15M11 5H4v15h15v-7"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
 folder:'<path d="M2.5 6a2 2 0 0 1 2-2h5l2.5 3h7.5a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2zM3 10h18"/>',
 album:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="9" r="1.4"/><path d="m3 17 4-4 4 4 5-6 5 5"/>',
 music:'<path d="M9 17V5l12-2v12M9 9l12-2"/><ellipse cx="5.8" cy="18" rx="3.2" ry="2.6"/><ellipse cx="17.8" cy="16" rx="3.2" ry="2.6"/>',
 play:'<path fill="currentColor" d="M7 4.5v15l12-7.5Z"/>',
 pause:'<path stroke-width="4.2" d="M8 5v14M16 5v14"/>',
 prev:'<path fill="currentColor" d="M18 5 7 12l11 7Z"/><path d="M5 5v14"/>',
 next:'<path fill="currentColor" d="m6 5 11 7-11 7Z"/><path d="M19 5v14"/>',
 volume:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
 repeat:'<path d="m15 2 3 3-3 3M18 5H8C4 5 3 8 3 11m6 11-3-3 3-3m-3 3h10q5 0 5-6"/>',
 up:'<path d="M5 15l7-7 7 7"/>',
 down:'<path d="M5 9l7 7 7-7"/>',

 paw:'<g fill="currentColor" stroke="none"><ellipse cx="4" cy="10" rx="2.45" ry="3.3" transform="rotate(-24 4 10)"/><ellipse cx="9" cy="5.6" rx="2.5" ry="3.5" transform="rotate(-9 9 5)"/><ellipse cx="15.3" cy="5.6" rx="2.5" ry="3.5" transform="rotate(10 15 5)"/><ellipse cx="20.3" cy="10" rx="2.4" ry="3.25" transform="rotate(24 20 10)"/><path d="M6 14Q12 5 18 14C23 21 18 23 14 21Q12 20 10 21C6 23 1 21 6 14Z"/></g>',
 search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5.4 5.4"/>',
 moon:'<path d="M20.8 14a9 9 0 0 1-11-11A9.25 9.25 0 1 0 20.8 14Z"/>',
 date:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 tag:'<path d="M3 4h9l9 9-8 8-10-10z"/><circle cx="8" cy="8.5" r="1.25"/>',
 star:'<path d="M10 3C9 10 8 11 2 12c6 0 7 2 8 9 1-7 2-8 8-9-6-1-7-2-8-9ZM19 2v6m-3-3h6"/>',
 home:'<path d="M3 10 12 3l9 7v10H3zM9 20v-7h6v7"/>',
 archives:'<path d="M4 8v12h16V8M2.5 4h19v4h-19zM10 12h4"/>',
 tags:'<path d="M4 9h16M4 15h16m-9-12L7 21M17 3l-4 18"/>',
 about:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-9 16-9 16 0"/>',
 menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 close:'<path d="m5 5 14 14M19 5 5 19"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 phone:'<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
 screen:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M12 17v4m-4 0h8"/>',
 cat:'<path d="M3.5 9 4 3l5 3a16 16 0 0 1 6 0l5-3 .5 6C24 18 18 21 12 21S0 18 3.5 9Z"/><path d="M8 12v1m8-1v1m-5 3 1 1 1-1"/>'
};
const icon=k=>`<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${svgs[k]}</svg>`;
export {esc,icon,svgs};
