// Original layered illustration. All eyes, hair sections, ears and mittens are independent joints.
const sides=fn=>[1,-1].map(s=>'<g transform="'+(s===1?'translate(0 0)':'translate(220 0) scale(-1 1)')+'">'+fn(s)+'</g>').join('');
const twin=shape=>sides(()=>shape);
const ears=twin(`<g class="cat-ear">
 <path fill="#322948" d="M35 84Q21 58 27 21Q29 10 39 14Q68 23 83 45L85 73Z"/>
 <path fill="#64527c" stroke="none" d="M31 23Q31 15 40 17L62 29Q39 22 31 23Z"/>
 <path fill="#ff98b6" d="M35 70Q26 46 33 24Q35 20 40 23Q60 34 68 54Z"/>
 <path fill="#ffebf3" stroke="#bb8cb9" stroke-width="1.2" d="M38 69L34 47L41 52L38 37Q59 47 59 61L58 73Z"/>
</g>`);
const eyes=sides(s=>`<g class="eye-box">
 <path d="M54 108C53 73 94 78 94 108C94 134 55 139 54 108Z" fill="white" stroke="none"/>
 <g clip-path="url(#swEye)">
 <g class="look"><ellipse cx="76" cy="109" rx="17.5" ry="22" fill="url(#swO)" stroke="#3c2959" stroke-width="1.9"/>
 <ellipse cx="76" cy="103" rx="9.7" ry="13" fill="#372664" stroke="none"/>
 <path d="M63 118Q73 125 89 116Q85 131 76 131Q66 131 63 118" fill="#93eeff" stroke="none"/>
 <g fill="white" stroke="none">
 <circle cx="${s===1?69:83}" cy="98" r="5.1"/><circle cx="85" cy="110" r="2"/>
 <circle cx="67" cy="115" r="1.5"/><ellipse cx="76" cy="125" rx="6" ry="4" fill="#fff8bf"/>
 <path d="M76 101Q76 110 85 111Q77 112 76 121Q75 112 67 111Q75 110 76 101Z" stroke="#ffce62" stroke-width=".7"/>
 </g></g></g>
 <path fill="#311e3c" stroke="none" d="M96 105C90 77 53 85 56 114Q52 109 52 102Q47 101 45 95L52 96L49 89L56 92Q70 74 88 88Q95 94 96 105Z"/>
 <path d="M57 91Q69 80 84 87" fill="none" stroke="#885b92" stroke-width="1.2"/>
</g>
<path class="happy-eye" d="M56 112Q72 90 91 108M51 107L57 110" stroke-width="5" stroke="#392047" fill="none" opacity="0"/>`);
const mitts=twin(`<g class="paw-wave">
  <path fill="url(#swW)" d="M74 229Q61 244 40 231Q21 221 26 192L33 172Q39 156 63 172L74 196Q89 207 74 229Z"/>
  <path d="M30 205Q45 218 75 200" fill="none" stroke="#dec6de" stroke-width="3"/>
  <path fill="#fff9fa" d="M28 189C22 175 29 160 38 163C42 151 53 154 55 162C65 159 69 169 66 177Q79 184 64 195Q40 208 28 189Z"/>
  <g fill="#ff91bb" stroke="none"><ellipse cx="36" cy="175" rx="4" ry="5"/><ellipse cx="47" cy="167" rx="4" ry="5"/><ellipse cx="58" cy="171" rx="4" ry="5"/><path d="M41 184Q44 173 53 179Q66 190 53 190L45 192Q36 191 41 184Z"/></g>
</g>`);
export const drawing=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 248" fill="none" stroke="#543965" stroke-width="2.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
 <defs>
 <linearGradient id="swH" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".58" stop-color="#f6eeff"/><stop offset=".87" stop-color="#e4d3ff"/><stop offset="1" stop-color="#ffaed6"/></linearGradient>
 <linearGradient id="swO" x2="0" y2="1"><stop stop-color="#1f1843"/><stop offset=".48" stop-color="#493c9e"/><stop offset=".76" stop-color="#997bff"/><stop offset="1" stop-color="#9cf4ff"/></linearGradient>
 <linearGradient id="swW" x2=".3" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="#f9e0e6"/></linearGradient>
 <linearGradient id="swB" x2=".2" y2="1"><stop stop-color="#fff7a9"/><stop offset=".45" stop-color="#ffca49"/><stop offset="1" stop-color="#f58636"/></linearGradient>
 <radialGradient id="swR"><stop stop-color="#ff90a7" stop-opacity=".8"/><stop offset="1" stop-color="#ffb0bb" stop-opacity="0"/></radialGradient>
 <clipPath id="swEye"><path d="M54 108C53 73 94 78 94 108C94 134 55 139 54 108Z"/></clipPath>
 <pattern id="swP" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0H10V10H0Z" fill="#ff8dc1" stroke="none"/><path d="M3 0V10M0 3H10" stroke="#ffedfa" stroke-width="4" stroke-opacity=".58"/></pattern>
 </defs>
 <ellipse cx="114" cy="236" rx="84" ry="8" stroke="none" fill="#221452" opacity=".17"/>
 <g class="body-rig">
 <path class="sw-tail" d="M144 219Q199 230 192 186C187 147 227 162 211 202Q198 246 132 232" fill="#322948"/>
 <path fill="url(#swH)" d="M40 72Q9 110 23 141Q20 156 10 156Q11 172 31 176Q24 188 14 185Q20 210 59 199L152 195Q202 216 208 182Q199 188 192 177Q213 171 212 151Q202 155 201 139Q213 106 177 61Z"/>
 <path fill="url(#swW)" d="M69 166Q107 142 154 168Q184 184 164 230Q112 248 58 230Q34 187 69 166Z"/>
 <path d="M70 205Q111 231 153 205M111 202V232" stroke="#e5c1d6"/>
 <path fill="url(#swW)" d="M65 192Q37 191 44 168Q45 149 65 148H156Q184 148 177 176Q175 192 156 192Q113 214 65 192Z"/>
 <g class="head-rig">
 ${ears}
 <path fill="url(#swH)" d="M24 99C12 21 108 11 144 30Q206 44 197 107Q196 161 154 165H60Q26 158 24 99Z"/>
 <path fill="#ffe8dd" stroke="#713c56" d="M38 109Q34 61 85 53Q173 39 183 103Q190 155 112 166Q34 160 38 109Z"/>
 <path fill="#fff1e8" stroke="none" d="M44 103Q64 82 87 84Q117 98 164 85Q207 138 134 160Q47 177 44 103"/>
 <g class="face-rig">
 ${twin(`<ellipse cx="58" cy="133" rx="27" ry="15" fill="url(#swR)" stroke="none"/><path d="M50 132l-2 5m8-6-2 6m8-6-2 5" stroke="#ff839e" stroke-width="1.6"/><path d="M62 78q10-8 19-4" stroke="#a67899" stroke-width="2"/>`)}
 ${eyes}
 <g class="smile"><path d="M99 130Q104 133 110 127Q114 133 121 130C121 155 99 154 99 130Z" fill="#be3859" stroke="#6b2645" stroke-width="2"/>
 <path d="M102 139Q110 132 118 139Q112 155 102 139" fill="#ff8ca1" stroke="none"/><path d="M113 131l4 5 2-5" stroke="none" fill="white"/></g>
 </g>
 ${twin(`<g class="hair-side">
 <path d="M36 64Q11 91 31 127Q26 139 16 133Q23 153 43 146Q44 157 34 159Q57 169 65 151Q34 144 50 97L46 73" fill="url(#swH)" stroke="#a176b7" stroke-width="1.7"/>
 <path d="M32 92Q26 119 37 130M26 142Q33 144 40 136" stroke="#fff" stroke-width="3.1"/>
 </g>`)}
 <path d="M37 82Q42 31 98 29Q160 22 183 80Q157 90 135 62Q132 78 150 88Q124 93 109 67Q107 81 123 95Q94 93 84 65Q75 89 55 93Q73 78 66 62Q49 74 42 96Z" fill="url(#swH)" stroke="#af8bc8" stroke-width="1.6"/>
 <path d="M91 43Q91 76 113 88M111 43Q116 70 134 77M62 47Q51 55 46 73" stroke="#d4b6ed" stroke-width="1.8"/>
 <path d="M73 45l7-5m6 0 4-2m31 4 7 6m7 4 2 2" stroke="white" stroke-width="5"/>
 <path class="curl" fill="url(#swH)" d="M106 33Q60 10 99 4C132-3 135 24 115 19Q124 11 107 11Q82 15 106 33" stroke="#996ead" stroke-width="1.9"/>
 <g transform="translate(155 53) rotate(-8)" stroke-width="1.7" stroke="#a75d38"><path d="M-16 0Q-4-15 11-4L17-9L17 8L11 4Q-4 14-16 0" fill="url(#swB)"/><circle cx="-7" cy="-1" r="1.7" fill="#422641" stroke="none"/><path d="M-2-6Q4 0-2 6" fill="none"/></g>
 <g transform="translate(180 77) rotate(12)" stroke="#963d79" fill="url(#swP)" stroke-width="2"><path d="M0 0L-10 23L-18 18L-6-2ZM0 0L11 22L18 15L5-1Z"/><path d="M0 1Q-26-25-20 4Q-21 20 0 5Q26 21 22 0Q26-22 0 1Z"/><rect x="-5" y="-5" width="10" height="12" rx="4"/></g>
 </g>
 <path d="M110 181Q74 151 80 178Q70 208 110 189Q148 207 141 182Q147 154 110 181" fill="#454998" stroke="#292459"/>
 <g class="bell" stroke="#8f472c"><circle cx="110" cy="188" r="14" fill="url(#swB)"/><path d="M97 186Q110 181 123 186M110 192V201"/><circle cx="110" cy="191" r="2" fill="#592b30"/><path d="M103 180L107 178" stroke="white" stroke-width="3"/></g>
 ${mitts}
 </g>
</svg>`;
