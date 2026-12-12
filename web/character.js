// A jointed tuxedo cat with separate ears, paws, bell, tail and eyes.
const mirror=draw=>[1,-1].map(s=>'<g transform="'+(s===1?'translate(0 0)':'translate(220 0) scale(-1 1)')+'">'+draw(s)+'</g>').join('');
const pair=paths=>mirror(()=>paths);
const ears=pair(`<g class="cat-ear">
 <path fill="#2c263c" d="M32 87Q18 53 28 14C33 2 68 26 87 49L82 76Z"/>
 <path fill="#ff9fb3" d="M34 72Q27 37 35 23Q42 19 70 52Z"/>
 <path d="M33 67L34 45L43 52L40 36Q62 43 62 59Z" fill="#ffe4ed" stroke="none"/>
 <path d="M33 17Q40 12 65 33" stroke="#625777" stroke-width="3"/>
</g>`);
const eyes=mirror(s=>`<g class="eye-box">
 <ellipse cx="70" cy="99" rx="24" ry="25.5" fill="#fff6df" stroke="#181428" stroke-width="4"/>
 <g clip-path="url(#cat-eye)"><g class="look">
  <circle cx="70" cy="99" r="23.5" fill="url(#iris)" stroke="#5d3027" stroke-width="1.5"/>
  <ellipse cx="70" cy="94" rx="17" ry="17" fill="#311728" stroke="none"/>
  <g stroke="none" fill="white"><circle cx="${s===1?62:78}" cy="87" r="6.4"/><circle cx="83" cy="98" r="2"/>
  <circle cx="60" cy="110" r="2.8"/><ellipse cx="73" cy="117" rx="7" ry="4.8" fill="#fffcb3"/>
  <path fill="#ffefc0" d="M70 94Q70 102 79 103Q70 104 70 112Q69 104 61 103Q69 102 70 94Z"/></g>
 </g></g>
 <path d="M52 79Q70 62 90 81" stroke="#48303f" stroke-width="3"/>
</g>
<path class="happy-eye" d="M50 105Q69 82 90 102" stroke="#351e36" stroke-width="6" opacity="0"/>`);
export const drawing=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 248" stroke="#251d3b" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">
<defs>
 <linearGradient id="coat" x2=".2" y2="1"><stop stop-color="#423750"/><stop offset="1" stop-color="#241e35"/></linearGradient>
 <linearGradient id="bib" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".75" stop-color="#fffaff"/><stop offset="1" stop-color="#ddd4fc"/></linearGradient>
 <linearGradient id="iris" x2="0" y2="1"><stop stop-color="#321a32"/><stop offset=".48" stop-color="#6b361f"/><stop offset=".8" stop-color="#f19a21"/><stop offset="1" stop-color="#ffdb62"/></linearGradient>
 <linearGradient id="gold" x2=".3" y2="1"><stop stop-color="#fff3a1"/><stop offset=".6" stop-color="#ffc443"/><stop offset="1" stop-color="#ed8235"/></linearGradient>
 <radialGradient id="blush"><stop stop-color="#ff90ae" stop-opacity=".84"/><stop offset="1" stop-color="#ffd3e1" stop-opacity="0"/></radialGradient>
 <clipPath id="cat-eye"><ellipse cx="70" cy="99" rx="23" ry="24"/></clipPath>
</defs>
<ellipse cx="116" cy="236" rx="79" ry="8" stroke="none" fill="#27133d" opacity=".15"/>
<g class="body-rig">
 <g class="sw-tail">
  <path d="M146 210Q188 216 185 180C183 159 211 157 212 181Q216 240 151 230Z" fill="url(#coat)"/>
  <path fill="url(#bib)" d="M184 190C172 155 213 149 212 187Q204 193 200 186L195 193Z"/>
 </g>
 <path d="M75 145Q45 174 57 216Q66 239 112 235Q181 234 165 176L145 144Z" fill="url(#coat)"/>
 <path d="M82 157Q65 194 79 217Q101 240 140 219Q157 199 139 163Z" fill="url(#bib)" stroke="none"/>
 ${pair(`<path d="M84 207C56 195 42 232 68 236Q104 245 102 222Q99 212 84 207Z" fill="url(#bib)"/>
 <path d="M75 226l-1 7m-7-9-2 7" stroke="#e7d2ed" stroke-width="2"/>`)}
 <g class="head-rig">
  ${ears}
  <path fill="url(#coat)" d="M14 106Q18 38 91 32L83 26Q96 23 106 27Q112 18 127 21L122 29Q195 34 205 99L210 95L206 112Q205 169 110 171Q19 170 14 110L9 99Z"/>
  <path d="M32 72Q52 41 85 40M162 45Q182 53 190 70" stroke="#655477" stroke-width="3"/>
  <path d="M16 115Q25 101 45 107Q87 118 110 54Q130 115 172 107Q195 102 204 115Q196 168 110 169Q29 166 16 115Z" fill="url(#bib)" stroke="none"/>
  <g class="face-rig">
   ${pair(`<ellipse cx="57" cy="133" rx="29" ry="15" fill="url(#blush)" stroke="none"/>
    <path d="M52 129l-3 6m11-6-3 6m11-6-3 6" stroke="#ff8caa" stroke-width="2"/>
    <path d="M36 125Q20 120 7 124M36 134Q17 135 11 141M41 142L25 151" stroke="#392641" stroke-width="2.5"/>`)}
   ${eyes}
   <g class="smile"><path fill="#fe91ab" stroke="#622342" d="M99 120Q110 110 121 120Q121 139 110 140Q99 139 99 120Z"/>
   <path d="M102 129Q110 123 118 129Q109 146 102 129Z" fill="#ffb8ba" stroke="none"/></g>
   <path d="M95 115Q99 126 110 114Q121 126 125 115" stroke="#622342" stroke-width="3" fill="white"/>
   <path d="M104 110Q104 105 110 106Q117 105 116 110L110 115Z" fill="#ff95b4" stroke="#da6089" stroke-width="1.5"/>
  </g>
 </g>
 <path d="M110 177Q71 146 82 177Q68 205 110 184Q151 205 138 177Q148 145 110 177Z" fill="#aaa4fc"/>
 <g class="bell" stroke="#965128" stroke-width="2.4"><circle cx="110" cy="185" r="12" fill="url(#gold)"/><path d="M99 184Q110 179 121 184M110 189V196"/><circle cx="110" cy="189" r="1.3" fill="#552525"/></g>
 <path d="M157 171Q181 188 144 213L127 196" fill="url(#coat)"/>
 <path fill="url(#bib)" d="M150 188C129 177 115 198 131 208C148 221 169 201 150 188Z"/>
 <g class="paw-wave">
  <path d="M76 178Q52 182 46 151L19 164Q23 209 69 207" fill="url(#coat)"/>
  <path fill="url(#bib)" d="M22 174Q9 167 13 153Q12 143 21 144Q24 133 34 139Q44 136 48 144Q60 149 55 165Q45 184 22 174Z"/>
  <g fill="#ff90b1" stroke="none"><ellipse cx="22" cy="152" rx="3" ry="4"/><ellipse cx="31" cy="146" rx="3.5" ry="4"/><ellipse cx="42" cy="147" rx="3.5" ry="4"/><ellipse cx="49" cy="155" rx="3" ry="4"/><path d="M27 159Q36 147 43 161Q46 171 35 168Q21 169 27 159Z"/></g>
 </g>
</g>
</svg>`;
