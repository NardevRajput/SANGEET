
const escapeXml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const playlistThemes = {
  "workout hits": {
    colors: ["#ff7547", "#c51f43", "#310e2c"],
    label: "ENERGY • POWER • MOVE",
    graphic: `
      <g transform="translate(200 160)" fill="#fff">
        <rect x="-100" y="-30" width="28" height="60" rx="6"/>
        <rect x="-58" y="-48" width="22" height="96" rx="6"/>
        <rect x="-35" y="-7" width="70" height="14" rx="5"/>
        <rect x="36" y="-48" width="22" height="96" rx="6"/>
        <rect x="72" y="-30" width="28" height="60" rx="6"/>
      </g>
      <path d="M30 275 L90 225 L130 260 L190 190 L240 235 L300 160 L370 225"
        fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="5"/>`,
  },
  "focus music": {
    colors: ["#5bbbe7", "#3156c9", "#14163b"],
    label: "FOCUS • FLOW • CREATE",
    graphic: `
      <circle cx="200" cy="170" r="82" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3"/>
      <circle cx="200" cy="170" r="58" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>
      <circle cx="200" cy="170" r="28" fill="#fff" fill-opacity=".2"/>
      <path d="M200 120 V170 L240 195" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M70 270 H330 M100 290 H300" stroke="#fff" stroke-opacity=".3" stroke-width="4"/>`,
  },
  "road trip": {
    colors: ["#ffc66d", "#e46b43", "#552444"],
    label: "DRIVE • EXPLORE • REPEAT",
    graphic: `
      <path d="M0 310 L145 170 L255 170 L400 310 V400 H0Z" fill="#171a30" fill-opacity=".8"/>
      <path d="M200 190 L178 400 M200 190 L230 400" stroke="#fff" stroke-opacity=".65" stroke-width="5" stroke-dasharray="17 17"/>
      <g transform="translate(200 230)">
        <path d="M-90 20 L-72 -25 Q-65 -40 -45 -40 H45 Q65 -40 72 -25 L90 20 V58 H-90Z" fill="#fff"/>
        <path d="M-55 -27 H55 L70 10 H-70Z" fill="#4a4c78"/>
        <rect x="-100" y="18" width="200" height="32" rx="9" fill="#ffcf8b"/>
        <circle cx="-58" cy="52" r="18" fill="#171a30" stroke="#fff" stroke-width="5"/>
        <circle cx="58" cy="52" r="18" fill="#171a30" stroke="#fff" stroke-width="5"/>
      </g>`,
  },
  "late night vibes": {
    colors: ["#9d65e8", "#512e93", "#100d32"],
    label: "AFTER DARK • SLOW DOWN",
    graphic: `
      <circle cx="270" cy="130" r="62" fill="#ffe7b1"/>
      <circle cx="295" cy="108" r="60" fill="#68439c"/>
      <path d="M0 260 L70 190 L125 235 L205 145 L270 220 L330 175 L400 245 V400 H0Z" fill="#171331"/>
      <g fill="#fff">
        <circle cx="72" cy="110" r="3"/><circle cx="135" cy="85" r="4"/>
        <circle cx="210" cy="60" r="3"/><circle cx="340" cy="75" r="3"/>
        <circle cx="55" cy="165" r="3"/><circle cx="350" cy="145" r="4"/>
      </g>`,
  },
  "lofi vibes": {
    colors: ["#76cfc6", "#3a729e", "#20254e"],
    label: "LOFI • CHILL • REPEAT",
    graphic: `
      <circle cx="270" cy="120" r="65" fill="#ffdf9d"/>
      <path d="M0 250 Q100 190 200 250 T400 230 V400 H0Z" fill="#142b4d" fill-opacity=".8"/>
      <g stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75">
        <path d="M60 170 V240 M80 150 V240 M100 185 V240 M120 160 V240 M140 195 V240"/>
      </g>`,
  },
  "party anthems": {
    colors: ["#ff4fb8", "#7837c9", "#21134d"],
    label: "PARTY • BEATS • REPEAT",
    graphic: `
      <g fill="#fff" opacity=".8">
        <rect x="65" y="160" width="12" height="80" rx="6"/>
        <rect x="88" y="125" width="12" height="115" rx="6"/>
        <rect x="111" y="175" width="12" height="65" rx="6"/>
        <rect x="134" y="105" width="12" height="135" rx="6"/>
        <rect x="157" y="145" width="12" height="95" rx="6"/>
        <rect x="180" y="85" width="12" height="155" rx="6"/>
        <rect x="203" y="150" width="12" height="90" rx="6"/>
        <rect x="226" y="120" width="12" height="120" rx="6"/>
        <rect x="249" y="170" width="12" height="70" rx="6"/>
        <rect x="272" y="135" width="12" height="105" rx="6"/>
      </g>`,
  },
  romantic: {
    colors: ["#ff9aab", "#d54878", "#501e54"],
    label: "LOVE • HEART • MELODY",
    graphic: `
      <path d="M200 250 C150 205 95 170 115 125 C135 85 180 110 200 140 C220 110 265 85 285 125 C305 170 250 205 200 250Z"
        fill="#fff" fill-opacity=".85"/>`,
  },
  "bollywood hits": {
    colors: ["#ffbb55", "#e34e46", "#53244f"],
    label: "BOLLYWOOD • HITS • MUSIC",
    graphic: `
      <circle cx="200" cy="165" r="78" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-opacity=".65" stroke-width="3"/>
      <path d="M180 115 L180 205 Q180 230 155 230 Q130 230 140 208 Q146 195 166 200 V130 L235 110 V185 Q235 210 210 210 Q185 210 195 188 Q202 175 221 180 V120Z" fill="#fff"/>`,
  },
  "daily mix": {
    colors: ["#65d5d3", "#367cc0", "#193253"],
    label: "YOUR DAY • YOUR MIX",
    graphic: `
      <circle cx="200" cy="170" r="75" fill="#fff" fill-opacity=".1" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>
      <path d="M160 165 L190 195 L245 130" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  "chill mix": {
    colors: ["#6ad3d1", "#457eb0", "#1d2649"],
    label: "CHILL • BREATHE • RESET",
    graphic: `
      <circle cx="275" cy="120" r="55" fill="#ffe8b3"/>
      <path d="M0 260 Q100 210 200 260 T400 250 V400 H0Z" fill="#18294a" fill-opacity=".8"/>
      <path d="M40 290 Q120 260 200 290 T360 290" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none"/>`,
  },
};

const albumPalettes = [
  ["#ffbb70", "#b74852", "#281b39"],
  ["#f6d36c", "#bd754b", "#342046"],
  ["#72dfc2", "#246c8c", "#111b39"],
  ["#fa76b8", "#702d92", "#201436"],
  ["#f6a56d", "#d44b37", "#341c32"],
  ["#80c8ff", "#4b4fd0", "#171c3f"],
  ["#d6a7ff", "#7143a4", "#201735"],
  ["#a5e879", "#29816d", "#122f37"],
];

function makeArtwork(title, subtitle, hue = 0, theme = null) {
  const t = String(title || "SANGEET");
  const sub = String(subtitle || "MUSIC");
  const palette =
    theme?.colors ||
    albumPalettes[Math.abs(Number(hue) || 0) % albumPalettes.length];

  const safeTitle = escapeXml(t);
  const safeSubtitle = escapeXml(sub);
  const label = escapeXml(theme?.label || "SANGEET • MUSIC");

  const graphic =
    theme?.graphic ||
    `<circle cx="275" cy="125" r="85" fill="#fff" fill-opacity=".12"/>
     <path d="M0 280 Q100 170 205 260 T400 220 V400 H0Z" fill="#101329" fill-opacity=".4"/>
     <g stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".65">
       <path d="M65 210 V265 M85 185 V265 M105 225 V265 M125 170 V265 M145 200 V265"/>
     </g>`;

  const svg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette[0]}"/>
        <stop offset="55%" stop-color="${palette[1]}"/>
        <stop offset="100%" stop-color="${palette[2]}"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#bg)"/>
    ${graphic}
    <text x="25" y="35" fill="#fff" font-family="Arial,sans-serif"
      font-size="12" letter-spacing="2" opacity=".85">${label}</text>
    <rect x="0" y="300" width="400" height="100" fill="#090b1b" fill-opacity=".48"/>
    <text x="24" y="345" fill="#fff" font-family="Arial,sans-serif"
      font-size="${t.length > 18 ? 23 : t.length > 12 ? 28 : 34}"
      font-weight="700">${safeTitle}</text>
    <text x="26" y="371" fill="#fff" font-family="Arial,sans-serif"
      font-size="15" opacity=".9">${safeSubtitle}</text>
  </svg>`;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const art = (h) =>
  makeArtwork("SANGEET", "MUSIC • FEEL THE MOMENT", h);

// Indian artists. Existing first 8 IDs are intentionally preserved.
const A = [
  { name: "Arijit Singh", wikiPage: "Arijit Singh" },
  { name: "Shreya Ghoshal", wikiPage: "Shreya Ghoshal" },
  { name: "Pritam", wikiPage: "Pritam (composer)" },
  { name: "Darshan Raval", wikiPage: "Darshan Raval" },
  { name: "Neha Kakkar", wikiPage: "Neha Kakkar" },
  { name: "Atif Aslam", wikiPage: "Atif Aslam" },
  { name: "Jubin Nautiyal", wikiPage: "Jubin Nautiyal" },
  { name: "Sunidhi Chauhan", wikiPage: "Sunidhi Chauhan" },
  { name: "A. R. Rahman", wikiPage: "A. R. Rahman" },
  { name: "Sonu Nigam", wikiPage: "Sonu Nigam" },
  { name: "Udit Narayan", wikiPage: "Udit Narayan" },
  { name: "Kumar Sanu", wikiPage: "Kumar Sanu" },
  { name: "Alka Yagnik", wikiPage: "Alka Yagnik" },
  { name: "Lata Mangeshkar", wikiPage: "Lata Mangeshkar" },
  { name: "Asha Bhosle", wikiPage: "Asha Bhosle" },
  { name: "Kishore Kumar", wikiPage: "Kishore Kumar" },
  { name: "Mohammed Rafi", wikiPage: "Mohammed Rafi" },
  { name: "KK", wikiPage: "K. K. (singer)" },
  { name: "Mohit Chauhan", wikiPage: "Mohit Chauhan" },
  { name: "Shaan", wikiPage: "Shaan (singer)" },
  { name: "Sukhwinder Singh", wikiPage: "Sukhwinder Singh" },
  { name: "B Praak", wikiPage: "B Praak" },
  { name: "Jasleen Royal", wikiPage: "Jasleen Royal" },
  { name: "Amit Trivedi", wikiPage: "Amit Trivedi" },
  { name: "Vishal-Shekhar", wikiPage: "Vishal–Shekhar" },
  { name: "Badshah", wikiPage: "Badshah (rapper)" },
  { name: "Yo Yo Honey Singh", wikiPage: "Yo Yo Honey Singh" },
  { name: "Diljit Dosanjh", wikiPage: "Diljit Dosanjh" },
  { name: "Guru Randhawa", wikiPage: "Guru Randhawa" },
  { name: "AP Dhillon", wikiPage: "AP Dhillon" },
  { name: "Sidhu Moose Wala", wikiPage: "Sidhu Moose Wala" },
  { name: "Anuv Jain", wikiPage: "Anuv Jain" },
  { name: "Prateek Kuhad", wikiPage: "Prateek Kuhad" },
  { name: "Palak Muchhal", wikiPage: "Palak Muchhal" },
  { name: "Monali Thakur", wikiPage: "Monali Thakur" },
  { name: "Kavita Krishnamurti", wikiPage: "Kavita Krishnamurti" },
  { name: "Hariharan", wikiPage: "Hariharan (singer)" },
  { name: "Shankar Mahadevan", wikiPage: "Shankar Mahadevan" },
  { name: "Vishal Mishra", wikiPage: "Vishal Mishra (singer)" },
  { name: "Sachet Tandon", wikiPage: "Sachet Tandon" },
  { name: "Tulsi Kumar", wikiPage: "Tulsi Kumar" },
  { name: "Mika Singh", wikiPage: "Mika Singh" },
  { name: "Kailash Kher", wikiPage: "Kailash Kher" },
];

export const artists = A.map((artist, i) => ({
  id: "a" + i,
  name: artist.name,
  wikiPage: artist.wikiPage,
  hue: 15 + i * 23,
  image: "",
}));

// Album credits and IDs retained in the same al0, al1 ... format.
const ALB = [
  {
    name: "Aashiqui 2",
    artistName: "Mithoon, Ankit Tiwari, Jeet Gannguli",
    artistId: "a0",
    year: 2013,
    hue: 0,
  },
  {
    name: "Ae Dil Hai Mushkil",
    artistName: "Pritam",
    artistId: "a2",
    year: 2016,
    hue: 1,
  },
  {
    name: "Kabir Singh",
    artistName: "Various Artists",
    artistId: "a0",
    year: 2019,
    hue: 2,
  },
  {
    name: "Brahmastra",
    artistName: "Pritam",
    artistId: "a2",
    year: 2022,
    hue: 3,
  },
  {
    name: "Rockstar",
    artistName: "A. R. Rahman",
    artistId: "a0",
    year: 2011,
    hue: 4,
  },
  {
    name: "Yeh Jawaani Hai Deewani",
    artistName: "Pritam",
    artistId: "a2",
    year: 2013,
    hue: 5,
  },
  {
    name: "Animal",
    artistName: "Various Artists",
    artistId: "a0",
    year: 2023,
    hue: 6,
  },
  {
    name: "Jawan",
    artistName: "Anirudh Ravichander",
    artistId: "a0",
    year: 2023,
    hue: 7,
  },
];

export const albums = ALB.map((album, i) => ({
  id: "al" + i,
  name: album.name,
  artistId: album.artistId,
  artistName: album.artistName,
  year: album.year,
  hue: album.hue,
  artwork: makeArtwork(album.name, album.artistName, album.hue),
  image: makeArtwork(album.name, album.artistName, album.hue),
}));

const albumSongs = [
  ["Tum Hi Ho", "Sunn Raha Hai", "Chahun Main Ya Naa"],
  ["Ae Dil Hai Mushkil", "Channa Mereya", "Bulleya"],
  ["Bekhayali", "Kaise Hua", "Tera Ban Jaunga"],
  ["Kesariya", "Deva Deva", "Dance Ka Bhoot"],
  ["Kun Faya Kun", "Nadaan Parindey", "Sadda Haq"],
  ["Badtameez Dil", "Balam Pichkari", "Kabira"],
  ["Arjan Vailly", "Hua Main", "Pehle Bhi Main"],
  ["Chaleya", "Zinda Banda", "Not Ramaiya Vastavaiya"],
];

const G = [
  "Bollywood",
  "Lo-fi",
  "Romantic",
  "Indie",
  "Pop",
  "Electronic",
  "Classical",
  "Rock",
];

const T = albumSongs.flat();

export const tracks = T.map((title, i) => {
  const albumIndex = Math.floor(i / 3);
  const album = albums[albumIndex];

  return {
    id: "t" + i,
    title,
    artistId: album.artistId,
    artistName: album.artistName,
    albumId: album.id,
    albumName: album.name,
    artwork: album.artwork,
    audioSrc: `/audio/sample${(i % 3) + 1}.wav`,
    duration: 12,
    genre: G[i % G.length],
    releaseYear: album.year,
  };
});

const P = [
  "Bollywood Hits",
  "Lofi Vibes",
  "Chill Mix",
  "Party Anthems",
  "Romantic",
  "Daily Mix",
  "Focus Music",
  "Late Night Vibes",
  "Workout Hits",
  "Road Trip",
];

export const playlists = P.map((name, i) => {
  const theme = playlistThemes[name.toLowerCase()];

  return {
    id: "p" + i,
    name,
    desc: `${name}: a Sangeet sample playlist.`,
    hue: 5 + i * 36,
    artwork: makeArtwork(name, theme?.label || "SANGEET PLAYLIST", i, theme),
    trackIds: Array.from(
      { length: 6 },
      (_, k) => "t" + ((i * 2 + k) % 24)
    ),
  };
});

export const genres = [
  "Bollywood",
  "Pop",
  "Romantic",
  "Classical",
  "Hip-Hop",
  "Electronic",
  "Indie",
  "Rock",
  "Jazz",
  "Lo-fi",
  "Devotional",
  "Workout",
].map((name, i) => ({
  id: name,
  name,
  hue: i * 30,
  artwork: makeArtwork(name, "EXPLORE GENRES", i),
}));

export const byId = (id) => tracks.find((track) => track.id === id);
