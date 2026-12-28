// The picture and the icon: a father and son holding hands on the shore. The sun rises with `p` (0 to 1).
const Art = (() => {
  // Feet at 0,0. The two of them are seen from behind, in coats and hats.
  const pair = `<g class="pair">
    <ellipse cx="16" cy="1" rx="44" ry="4" fill="#030B18" opacity=".5"/>
    <path d="M-13 0L-11-38H11L13 0H3L0-28-3 0Z" fill="#0B1A33"/>
    <path d="M-15-34Q-18-68-9-74Q0-79 9-74Q18-68 15-34Q0-30-15-34Z" fill="#2F6E9B"/>
    <path d="M-12-70Q-20-60-20-40" stroke="#285F88" stroke-width="7.500" stroke-linecap="round" fill="none"/>
    <path d="M12-70Q19-56 24-37" stroke="#285F88" stroke-width="7.500" stroke-linecap="round" fill="none"/>
    <path d="M-8-75Q0-69 8-75V-80H-8Z" fill="#BFD9EE"/>
    <circle cx="0" cy="-86" r="9.500" fill="#1D4F78"/><path d="M-10.500-80Q-11.500-99 0-99T10.500-80Z" fill="#1D4F78"/><rect x="-11.500" y="-83" width="23" height="6" rx="3" fill="#3C86B8"/>
    <g transform="translate(40 0)">
      <path d="M-8 0L-7-19H7L8 0H1.500L0-13-1.500 0Z" fill="#0B1A33"/>
      <path d="M-10-16Q-12-38-6-42Q0-45 6-42Q12-38 10-16Q0-13-10-16Z" fill="#E8655F"/>
      <path d="M-8-38L-15.500-36.500" stroke="#CF534E" stroke-width="6" stroke-linecap="round"/>
      <path d="M8-38Q13-31 13-22" stroke="#CF534E" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M-5.500-42Q0-38 5.500-42V-46H-5.500Z" fill="#FFE08A"/>
      <circle cx="0" cy="-51" r="8" fill="#F0B44C"/><path d="M-9-46Q-10-62 0-62T9-46Z" fill="#F0B44C"/><rect x="-9.800" y="-49" width="19.600" height="5" rx="2.200" fill="#FFD27A"/><circle cx="0" cy="-63" r="3" fill="#FFF1CF"/>
    </g>
    <circle cx="24.500" cy="-36.500" r="4" fill="#DDEBFA"/>
  </g>`;
  const defs = `<defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0A2348"/><stop offset=".6" stop-color="#17507F"/><stop offset="1" stop-color="#2E7FA3"/></linearGradient>
    <linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#2A3F7A" stop-opacity=".2"/><stop offset=".45" stop-color="#C46A7C" stop-opacity=".55"/><stop offset=".72" stop-color="#FFB26B"/></linearGradient>
    <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#1B6288"/><stop offset="1" stop-color="#081F3E"/></linearGradient>
    <radialGradient id="sun"><stop stop-color="#FFF6D2"/><stop offset=".28" stop-color="#FFE9A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient></defs>`;
  const stars = [[30,95],[88,82],[150,28],[205,64],[238,22],[290,40],[372,30],[352,84],[180,104],[262,72]];
  const scene = p => `<svg class="sc" viewBox="0 0 400 260" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${defs}
    <rect width="400" height="200" fill="url(#sky)"/><rect class="fade" width="400" height="200" fill="url(#dawn)" opacity="${.8 * p}"/>
    <g class="fade" fill="#E8F3FF" opacity="${.85 - .7 * p}">${stars.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.6}"/>`).join('')}</g>
    <g class="sun" style="transform:translateY(${58 * (1 - p)}px)"><circle cx="232" cy="118" r="78" fill="url(#sun)" opacity="${.25 + .75 * p}"/><circle cx="232" cy="118" r="17" fill="#FFF3C4"/></g>
    <path d="M0 176L46 134 74 156 118 108 160 158 196 138 238 170 286 130 330 164 366 140 400 160V200H0Z" fill="#16466F"/>
    <path d="M118 108L104 124 114 121 121 127 131 123ZM286 130L275 140 284 138 291 142 298 140Z" fill="#CFE4F5" opacity=".75"/>
    <path d="M0 186Q70 164 140 180T270 176T400 182V200H0Z" fill="#0D3155"/>
    <rect y="188" width="400" height="72" fill="url(#sea)"/>
    <g class="fade" fill="#FFE9A0" opacity="${.65 * p}"><rect x="205" y="192" width="54" height="3" rx="1.500"/><rect x="214" y="200" width="40" height="3" rx="1.500"/><rect x="200" y="208" width="50" height="3" rx="1.500"/><rect x="216" y="216" width="26" height="3" rx="1.500"/></g>
    <g stroke="#7FD4EE" stroke-linecap="round" opacity=".35" stroke-width="1.500"><path d="M20 206h46M96 216h30M150 203h30M60 238h60M170 230h30M30 250h30"/></g>
    <path d="M196 260Q250 226 320 222T400 214V260Z" fill="#C9A878"/><path d="M196 260Q250 226 320 222T400 214V219Q340 224 300 231T214 260Z" fill="#E9F6FF" opacity=".75"/>
    <g transform="translate(310 246) scale(1.12)">${pair}</g></svg>`;
  // `full`: square to the edges, for the home screen (Android cuts its own shape).
  const icon = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="A father and son holding hands on the shore">${defs}
    <rect width="100" height="100" fill="url(#sky)"/><rect width="100" height="74" fill="url(#dawn)" opacity=".85"/>
    <circle cx="60" cy="40" r="42" fill="url(#sun)"/><circle cx="60" cy="40" r="15" fill="#FFF3C4"/>
    <path d="M0 62L16 44 28 56 40 48 54 60 70 46 84 58 100 48V72H0Z" fill="#16466F"/><rect y="62" width="100" height="38" fill="url(#sea)"/>
    <path d="M0 82Q50 70 100 80V100H0Z" fill="#C9A878"/><path d="M0 82Q50 70 100 80V82.500Q50 73 0 85Z" fill="#E9F6FF" opacity=".8"/>
    <g transform="translate(39 84) scale(.62)">${pair}</g></svg>`;
  return { scene, icon };
})();
if (typeof module !== 'undefined') module.exports = Art;
