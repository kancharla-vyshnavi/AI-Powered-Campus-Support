// Bundled client module: illustrations.js
if (typeof window !== "undefined") {
/* Custom SVG Logo, Icons, and Concept-Matched Campus & Student Illustrations */
window.UniArt = (() => {
  const logoSvg = (size = 32) => `
    <svg width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M18 5L3 12.2L18 19.4L33 12.2L18 5Z" fill="#1C2143" stroke="#1C2143" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M9 16.5V23.2C9 25.8 13.03 28 18 28C22.97 28 27 25.8 27 23.2V16.5" stroke="#1C2143" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M30.5 14V23.5" stroke="#6C3CE9" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="30.5" cy="24.5" r="2" fill="#6C3CE9"/>
    </svg>`;

  const icons = {
    dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>`,
    bot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4"/><circle cx="12" cy="3" r="1.2" fill="currentColor"/><circle cx="9.5" cy="13.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="13.5" r="1.2" fill="currentColor"/><path d="M9.5 17h5"/><path d="M2 13h2M20 13h2"/></svg>`,
    solver: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v4l2.8 2.8"/><path d="M9 12l2 2 4-4"/></svg>`,
    book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h6"/></svg>`,
    tickets: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 9h10M7 13h6M7 17h4"/></svg>`,
    submit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6M9 15h6"/></svg>`,
    bell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><path d="M20.5 20.5L16.65 16.65"/></svg>`,
    logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>`,
    building: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M10 21v-3h4v3"/></svg>`,
    routing: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.5 6h7M6 8.5V14a4 4 0 0 0 4 4h5.5"/></svg>`,
    megaphone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h2l4 5h2l-2-5h5l5 3V7l-5 3H4a1 1 0 0 0-1 1z"/></svg>`,
    activity: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
    chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1z"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><polyline points="3 7 12 13 21 7"/></svg>`,
    lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>`,
    eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a21.74 21.74 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`,
    bolt: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
    layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>`,
    monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
    wallet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6"/><path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6"/></svg>`,
    heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10z"/></svg>`,
    fileText: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>`,
    checkCircle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    refresh: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
    alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    send: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>`,
    paperclip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
    chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
    menu: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    thumbUp: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`,
    thumbDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>`,
  };

  function icon(name, cls = "icon-svg") {
    return `<span class="${cls}" aria-hidden="true">${icons[name] || icons.book}</span>`;
  }

  /* Campus illustration matching the UniCare login reference image */
  function campusIllustration() {
    return `
      <svg class="campus-svg" viewBox="0 0 540 220" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="University Campus Illustration">
        <defs>
          <linearGradient id="skyWash" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E5E9FF" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#DDD6FE" stop-opacity="0.35"/>
          </linearGradient>
          <linearGradient id="lawnGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#C7E8CA"/>
            <stop offset="50%" stop-color="#E8F5E9"/>
            <stop offset="100%" stop-color="#C7E8CA"/>
          </linearGradient>
          <linearGradient id="bldgWall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#ECEFF9"/>
          </linearGradient>
          <linearGradient id="roofGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6B75A1"/>
            <stop offset="100%" stop-color="#4A527A"/>
          </linearGradient>
        </defs>
        <!-- Soft clouds -->
        <ellipse cx="115" cy="52" rx="46" ry="14" fill="#FFFFFF" opacity="0.75"/>
        <ellipse cx="430" cy="44" rx="58" ry="16" fill="#FFFFFF" opacity="0.75"/>
        <ellipse cx="370" cy="64" rx="34" ry="10" fill="#FFFFFF" opacity="0.55"/>

        <!-- Distant campus silhouette -->
        <rect x="65" y="132" width="410" height="58" rx="4" fill="#DDE3F7" opacity="0.65"/>

        <!-- Left & Right Wings -->
        <rect x="108" y="106" width="108" height="84" rx="3" fill="url(#bldgWall)" stroke="#D4DCF2" stroke-width="1.5"/>
        <rect x="324" y="106" width="108" height="84" rx="3" fill="url(#bldgWall)" stroke="#D4DCF2" stroke-width="1.5"/>
        <rect x="103" y="100" width="118" height="8" rx="2" fill="url(#roofGrad)"/>
        <rect x="319" y="100" width="118" height="8" rx="2" fill="url(#roofGrad)"/>

        <!-- Wing Windows -->
        <g fill="#B8C4EC">
          <rect x="122" y="118" width="14" height="20" rx="2"/><rect x="148" y="118" width="14" height="20" rx="2"/><rect x="174" y="118" width="14" height="20" rx="2"/>
          <rect x="122" y="148" width="14" height="22" rx="2"/><rect x="148" y="148" width="14" height="22" rx="2"/><rect x="174" y="148" width="14" height="22" rx="2"/>
          <rect x="342" y="118" width="14" height="20" rx="2"/><rect x="368" y="118" width="14" height="20" rx="2"/><rect x="394" y="118" width="14" height="20" rx="2"/>
          <rect x="342" y="148" width="14" height="22" rx="2"/><rect x="368" y="148" width="14" height="22" rx="2"/><rect x="394" y="148" width="14" height="22" rx="2"/>
        </g>

        <!-- Center Neoclassical Portico -->
        <rect x="206" y="88" width="128" height="102" fill="#FFFFFF" stroke="#CFD8F3" stroke-width="1.5"/>
        <!-- Dome / Cupola + Purple Flag -->
        <path d="M244 62C244 47 256 38 270 38C284 38 296 47 296 62H244Z" fill="#DCE3FA" stroke="#B4C0E8" stroke-width="1.4"/>
        <line x1="270" y1="38" x2="270" y2="14" stroke="#4A527A" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M270 15L292 21L270 27Z" fill="#6C3CE9"/>
        <!-- Pediment -->
        <polygon points="196,88 270,56 344,88" fill="#5D6692"/>
        <polygon points="208,85 270,61 332,85" fill="#F5F7FF"/>
        <circle cx="270" cy="76" r="5" fill="#6C3CE9" opacity="0.85"/>
        <!-- Columns -->
        <g fill="#EDF0FA" stroke="#CBD4F0" stroke-width="1.2">
          <rect x="218" y="92" width="10" height="90" rx="2"/>
          <rect x="242" y="92" width="10" height="90" rx="2"/>
          <rect x="288" y="92" width="10" height="90" rx="2"/>
          <rect x="312" y="92" width="10" height="90" rx="2"/>
        </g>
        <!-- Grand Entrance Arch -->
        <path d="M256 188V146C256 138 262 132 270 132C278 132 284 138 284 146V188H256Z" fill="#3B4268"/>
        <rect x="268" y="138" width="4" height="50" fill="#5D6692"/>
        <!-- Entrance Steps -->
        <rect x="236" y="184" width="68" height="6" rx="1.5" fill="#E3E8F8"/>
        <rect x="228" y="190" width="84" height="6" rx="1.5" fill="#D5DCF3"/>

        <!-- Lush Campus Trees Left -->
        <circle cx="54" cy="126" r="36" fill="#46A76C"/>
        <circle cx="82" cy="142" r="28" fill="#5FC27F"/>
        <circle cx="32" cy="150" r="26" fill="#388E5B"/>
        <rect x="52" y="156" width="8" height="36" rx="3" fill="#7D5A44"/>
        <!-- Bushes -->
        <ellipse cx="102" cy="186" rx="24" ry="12" fill="#5FC27F"/>
        <ellipse cx="145" cy="188" rx="20" ry="10" fill="#74CF91"/>

        <!-- Lush Campus Trees Right -->
        <circle cx="484" cy="134" r="34" fill="#46A76C"/>
        <circle cx="456" cy="152" r="24" fill="#63C784"/>
        <circle cx="508" cy="158" r="22" fill="#378B59"/>
        <rect x="480" y="162" width="8" height="32" rx="3" fill="#7D5A44"/>
        <ellipse cx="424" cy="187" rx="24" ry="11" fill="#5FC27F"/>

        <!-- Ground & Walkway -->
        <path d="M10 194Q270 184 530 194L540 218H0L10 194Z" fill="url(#lawnGrad)"/>
        <polygon points="244,194 296,194 338,218 202,218" fill="#F1F3FA"/>
        <line x1="270" y1="194" x2="270" y2="218" stroke="#E0E5F5" stroke-width="1.5" stroke-dasharray="4 4"/>
      </svg>`;
  }

  /* Student with laptop & campus backdrop for Student Dashboard hero banner */
  function studentHeroIllustration() {
    return `
      <svg class="hero-art-svg" viewBox="0 0 320 185" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Student using UniCare portal">
        <!-- Soft campus silhouette in background -->
        <rect x="64" y="56" width="166" height="82" rx="4" fill="#FFFFFF" opacity="0.7"/>
        <polygon points="94,56 147,30 200,56" fill="#D4DAFA" opacity="0.9"/>
        <rect x="108" y="64" width="10" height="58" fill="#E6EAFF"/>
        <rect x="132" y="64" width="10" height="58" fill="#E6EAFF"/>
        <rect x="156" y="64" width="10" height="58" fill="#E6EAFF"/>
        <rect x="180" y="64" width="10" height="58" fill="#E6EAFF"/>
        <!-- Trees -->
        <circle cx="48" cy="108" r="28" fill="#63C784" opacity="0.85"/>
        <circle cx="72" cy="122" r="20" fill="#4BAE6E" opacity="0.85"/>
        <circle cx="282" cy="94" r="32" fill="#77D294" opacity="0.85"/>
        <circle cx="304" cy="118" r="22" fill="#4BAE6E" opacity="0.85"/>

        <!-- Student Character -->
        <!-- Hair back -->
        <path d="M198 66C198 46 214 36 232 36C250 36 262 50 262 72C262 96 256 112 246 118H206C198 110 198 86 198 66Z" fill="#1F244B"/>
        <!-- Shoulders / Lavender sweater -->
        <path d="M174 178C178 138 198 118 228 118C258 118 278 138 282 178H174Z" fill="#DCD6FF"/>
        <path d="M214 118L228 136L242 118" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <!-- Backpack straps -->
        <path d="M202 124C198 142 198 158 200 176" stroke="#6C3CE9" stroke-width="9" stroke-linecap="round"/>
        <path d="M254 124C258 142 258 158 256 176" stroke="#6C3CE9" stroke-width="9" stroke-linecap="round"/>
        <!-- Neck & Face -->
        <rect x="220" y="96" width="16" height="24" rx="7" fill="#F8C9A9"/>
        <circle cx="228" cy="74" r="24" fill="#FCD4B8"/>
        <!-- Hair fringe -->
        <path d="M204 68C208 48 224 42 242 46C250 48 254 58 252 68C244 58 224 56 204 68Z" fill="#1F244B"/>
        <!-- Eyes & Friendly Smile -->
        <circle cx="219" cy="74" r="2.6" fill="#1F244B"/>
        <circle cx="236" cy="74" r="2.6" fill="#1F244B"/>
        <path d="M222 84C225 88 231 88 234 84" stroke="#C8755A" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="214" cy="80" r="3" fill="#F5A3A3" opacity="0.45"/>
        <circle cx="241" cy="80" r="3" fill="#F5A3A3" opacity="0.45"/>

        <!-- Laptop -->
        <path d="M114 116L182 116L194 166L126 166L114 116Z" fill="#A5B4FC" stroke="#6366F1" stroke-width="2"/>
        <circle cx="154" cy="141" r="6" fill="#FFFFFF" opacity="0.85"/>
        <rect x="116" y="166" width="112" height="10" rx="5" fill="#7C5CFA"/>
        <!-- Hand typing -->
        <ellipse cx="204" cy="164" rx="14" ry="7" fill="#FCD4B8"/>
      </svg>`;
  }

  /* Purple Robot Avatar matching AI Support Assistant concept */
  function aiBotAvatar(size = 44) {
    return `
      <div class="ai-bot-avatar" style="width:${size}px;height:${size}px;">
        <svg viewBox="0 0 36 36" width="${Math.round(size * 0.65)}" height="${Math.round(size * 0.65)}" fill="none" xmlns="http://www.w3.org/2000/svg">
          <line x1="18" y1="4" x2="18" y2="9" stroke="#6C3CE9" stroke-width="2.4" stroke-linecap="round"/>
          <circle cx="18" cy="4" r="2.2" fill="#6C3CE9"/>
          <rect x="6" y="9" width="24" height="19" rx="7" fill="#6C3CE9"/>
          <rect x="10" y="14" width="16" height="9" rx="4" fill="#FFFFFF"/>
          <circle cx="14.5" cy="18.5" r="1.9" fill="#6C3CE9"/>
          <circle cx="21.5" cy="18.5" r="1.9" fill="#6C3CE9"/>
          <path d="M3 16.5C3 15.67 3.67 15 4.5 15H6V22H4.5C3.67 22 3 21.33 3 20.5V16.5Z" fill="#9D7CFF"/>
          <path d="M30 15H31.5C32.33 15 33 15.67 33 16.5V20.5C33 21.33 32.33 22 31.5 22H30V15Z" fill="#9D7CFF"/>
        </svg>
      </div>`;
  }

  return {
    logoSvg,
    icon,
    campusIllustration,
    studentHeroIllustration,
    aiBotAvatar,
  };
})();

}
export {};
