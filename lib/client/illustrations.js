// Bundled client module: illustrations.js — Midnight Blue Edition
if (typeof window !== "undefined") {
window.UniArt = (() => {
  /* UniCare Graduation Cap Logo — "light" for dark navy sidebar/hero, "dark" for white surfaces */
  const logoSvg = (size = 34, variant = "light") => {
    const primary = variant === "light" ? "#FFFFFF" : "#243B53";
    const accent = variant === "light" ? "#D9EAFB" : "#486581";
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 38 38" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="2" y="2" width="34" height="34" rx="10" fill="${variant === "light" ? "rgba(217,234,251,0.16)" : "#D9EAFB"}" stroke="${variant === "light" ? "rgba(217,234,251,0.35)" : "#B8DAFA"}" stroke-width="1.2"/>
        <path d="M19 9L7 14.8L19 20.6L31 14.8L19 9Z" fill="${primary}" stroke="${primary}" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M12 18.2V23.8C12 25.9 15.13 27.8 19 27.8C22.87 27.8 26 25.9 26 23.8V18.2" stroke="${primary}" stroke-width="2.1" stroke-linecap="round"/>
        <path d="M29 16.2V24.5" stroke="${accent}" stroke-width="2.1" stroke-linecap="round"/>
        <circle cx="29" cy="25.5" r="1.9" fill="${accent}"/>
      </svg>`;
  };

  const icons = {
    dashboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>`,
    bot: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4"/><circle cx="12" cy="3" r="1.2" fill="currentColor"/><circle cx="9.5" cy="13.5" r="1.2" fill="currentColor"/><circle cx="14.5" cy="13.5" r="1.2" fill="currentColor"/><path d="M9.5 17h5"/><path d="M2 13h2M20 13h2"/></svg>`,
    solver: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg>`,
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
    thumbDown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2 2 0 0 1-2.33 2H17"/></svg>`,
    sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.2L19 10l-5.1 1.8L12 17l-1.9-5.2L5 10l5.1-1.8L12 3z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z"/></svg>`,
  };

  function icon(name, cls = "icon-svg") {
    return `<span class="${cls}" aria-hidden="true">${icons[name] || icons.book}</span>`;
  }

  /* Flowing Blue Wave Background for Login Page */
  function loginWaveBackdrop() {
    return `
      <svg viewBox="0 0 1440 900" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="waveGrad1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#D9EAFB" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#486581" stop-opacity="0.06"/>
          </linearGradient>
          <linearGradient id="waveGrad2" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#486581" stop-opacity="0.28"/>
            <stop offset="55%" stop-color="#D9EAFB" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#F0F4F8" stop-opacity="0.92"/>
          </linearGradient>
        </defs>
        <path d="M0 140C280 40 520 280 860 150C1140 42 1320 110 1440 60V900H0V140Z" fill="url(#waveGrad1)"/>
        <path d="M620 0C710 210 560 440 690 670C770 810 930 880 1440 900V0H620Z" fill="url(#waveGrad2)"/>
        <path d="M0 640C260 560 540 740 900 640C1160 568 1340 630 1440 590V900H0V640Z" fill="#D9EAFB" opacity="0.20"/>
      </svg>`;
  }

  /* Sidebar Flowing Blue Wave Pattern near Bottom */
  function sidebarBottomWaves() {
    return `
      <svg viewBox="0 0 260 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M0 44C62 12 124 78 192 46C222 32 244 26 260 32V140H0V44Z" fill="#486581" opacity="0.55"/>
        <path d="M0 76C72 48 140 108 214 74C234 65 248 62 260 66V140H0V76Z" fill="#D9EAFB" opacity="0.28"/>
      </svg>`;
  }

  /* Dashboard Greeting Banner Waves + Subtle Campus Silhouette */
  function greetingBannerArt() {
    return `
      <svg viewBox="0 0 1100 180" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M0 120C240 60 480 170 760 104C920 68 1020 88 1100 72V180H0V120Z" fill="#D9EAFB" opacity="0.65"/>
        <path d="M0 148C280 105 560 180 860 132C980 112 1050 122 1100 116V180H0V148Z" fill="#B8DAFA" opacity="0.45"/>
        <!-- Subtle architectural university silhouette on the right -->
        <g opacity="0.22" fill="#243B53">
          <rect x="740" y="76" width="84" height="72" rx="2"/>
          <rect x="916" y="76" width="84" height="72" rx="2"/>
          <rect x="822" y="54" width="96" height="94" rx="2"/>
          <polygon points="814,54 870,24 926,54"/>
          <rect x="836" y="66" width="8" height="68" fill="#FFFFFF"/>
          <rect x="854" y="66" width="8" height="68" fill="#FFFFFF"/>
          <rect x="878" y="66" width="8" height="68" fill="#FFFFFF"/>
          <rect x="896" y="66" width="8" height="68" fill="#FFFFFF"/>
          <circle cx="718" cy="116" r="24"/>
          <circle cx="1016" cy="112" r="26"/>
        </g>
      </svg>`;
  }

  /* Navy AI Hero Card Wave Backdrop */
  function aiHeroWave() {
    return `
      <svg viewBox="0 0 720 260" preserveAspectRatio="none" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M0 160C180 95 360 225 560 140C635 108 685 105 720 116V260H0V160Z" fill="#486581" opacity="0.55"/>
        <path d="M0 205C220 155 410 250 610 186C665 168 698 168 720 174V260H0V205Z" fill="#D9EAFB" opacity="0.25"/>
      </svg>`;
  }

  /* Friendly AI Graduation-Cap Robot Illustration (Midnight Navy + Steel Blue + Light Blue + White) */
  function aiRobotIllustration() {
    return `
      <svg viewBox="0 0 240 240" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="UniCare AI Graduation Cap Robot">
        <defs>
          <linearGradient id="robBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="100%" stop-color="#D9EAFB"/>
          </linearGradient>
          <linearGradient id="robCap" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1B3147"/>
            <stop offset="100%" stop-color="#334E68"/>
          </linearGradient>
        </defs>
        <!-- Soft glowing halo -->
        <circle cx="120" cy="128" r="84" fill="#D9EAFB" opacity="0.14"/>
        <circle cx="120" cy="128" r="64" fill="#D9EAFB" opacity="0.16"/>

        <!-- Floating shadow -->
        <ellipse cx="120" cy="216" rx="46" ry="9" fill="#102A43" opacity="0.32"/>

        <!-- Graduation Cap -->
        <polygon points="120,26 58,52 120,76 182,52" fill="url(#robCap)" stroke="#D9EAFB" stroke-width="2" stroke-linejoin="round"/>
        <path d="M88 64V80C88 86 102 92 120 92C138 92 152 86 152 80V64" fill="#243B53" stroke="#D9EAFB" stroke-width="1.6"/>
        <path d="M174 56V84" stroke="#D9EAFB" stroke-width="3" stroke-linecap="round"/>
        <circle cx="174" cy="88" r="4.5" fill="#D9EAFB"/>

        <!-- Robot Head -->
        <rect x="66" y="78" width="108" height="72" rx="28" fill="url(#robBody)" stroke="#FFFFFF" stroke-width="2.5"/>
        <!-- Ear pods -->
        <rect x="54" y="102" width="12" height="26" rx="6" fill="#486581" stroke="#D9EAFB" stroke-width="1.5"/>
        <rect x="174" y="102" width="12" height="26" rx="6" fill="#486581" stroke="#D9EAFB" stroke-width="1.5"/>
        <!-- Visor Screen -->
        <rect x="80" y="92" width="80" height="44" rx="18" fill="#1B3147"/>
        <!-- Friendly glowing light-blue eyes & smile -->
        <circle cx="104" cy="112" r="7" fill="#D9EAFB"/>
        <circle cx="136" cy="112" r="7" fill="#D9EAFB"/>
        <circle cx="106" cy="110" r="2.2" fill="#FFFFFF"/>
        <circle cx="138" cy="110" r="2.2" fill="#FFFFFF"/>
        <path d="M111 124C115 129 125 129 129 124" stroke="#D9EAFB" stroke-width="2.8" stroke-linecap="round"/>

        <!-- Neck & Torso -->
        <rect x="106" y="148" width="28" height="10" rx="4" fill="#486581"/>
        <path d="M78 176C78 162 90 154 106 154H134C150 154 162 162 162 176V194C162 203 154 208 144 208H96C86 208 78 203 78 194V176Z" fill="url(#robBody)" stroke="#FFFFFF" stroke-width="2"/>
        <!-- Chest AI badge -->
        <rect x="98" y="168" width="44" height="24" rx="8" fill="#243B53"/>
        <path d="M110 180H130M120 174V186" stroke="#D9EAFB" stroke-width="2.4" stroke-linecap="round"/>

        <!-- Left Arm -->
        <path d="M78 168C64 172 58 184 62 196" stroke="#D9EAFB" stroke-width="11" stroke-linecap="round"/>
        <!-- Right Waving Arm -->
        <path d="M162 168C178 162 190 148 194 132" stroke="#D9EAFB" stroke-width="11" stroke-linecap="round"/>
        <circle cx="195" cy="128" r="8" fill="#FFFFFF" stroke="#486581" stroke-width="2"/>
      </svg>`;
  }

  /* University Campus Building Illustration (Midnight Blue Palette for Login Bottom) */
  function campusIllustration() {
    return `
      <svg viewBox="0 0 560 150" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="University Campus Building">
        <defs>
          <linearGradient id="campSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#243B53" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="#1B3147" stop-opacity="0.7"/>
          </linearGradient>
        </defs>
        <rect width="560" height="150" fill="url(#campSky)"/>
        <!-- Flowing sky wave -->
        <path d="M0 44C140 16 290 66 440 34C490 22 528 24 560 32V150H0V44Z" fill="#486581" opacity="0.28"/>

        <!-- Campus Wings -->
        <rect x="86" y="68" width="118" height="64" rx="3" fill="#F0F4F8"/>
        <rect x="356" y="68" width="118" height="64" rx="3" fill="#F0F4F8"/>
        <rect x="80" y="62" width="130" height="7" rx="2" fill="#486581"/>
        <rect x="350" y="62" width="130" height="7" rx="2" fill="#486581"/>

        <!-- Wing Windows -->
        <g fill="#486581" opacity="0.65">
          <rect x="100" y="78" width="14" height="16" rx="2"/><rect x="128" y="78" width="14" height="16" rx="2"/><rect x="156" y="78" width="14" height="16" rx="2"/>
          <rect x="100" y="102" width="14" height="18" rx="2"/><rect x="128" y="102" width="14" height="18" rx="2"/><rect x="156" y="102" width="14" height="18" rx="2"/>
          <rect x="372" y="78" width="14" height="16" rx="2"/><rect x="400" y="78" width="14" height="16" rx="2"/><rect x="428" y="78" width="14" height="16" rx="2"/>
          <rect x="372" y="102" width="14" height="18" rx="2"/><rect x="400" y="102" width="14" height="18" rx="2"/><rect x="428" y="102" width="14" height="18" rx="2"/>
        </g>

        <!-- Central Hall & Portico -->
        <rect x="200" y="52" width="160" height="80" fill="#FFFFFF" stroke="#D9E2EC" stroke-width="1.2"/>
        <path d="M254 32C254 20 266 13 280 13C294 13 306 20 306 32H254Z" fill="#D9EAFB"/>
        <line x1="280" y1="13" x2="280" y2="2" stroke="#D9EAFB" stroke-width="2"/>
        <polygon points="280,2 298,7 280,12" fill="#D9EAFB"/>
        <polygon points="190,52 280,24 370,52" fill="#486581"/>
        <polygon points="206,50 280,29 354,50" fill="#D9EAFB"/>

        <!-- Classical Columns -->
        <g fill="#E6EEF6">
          <rect x="214" y="56" width="11" height="72" rx="2"/>
          <rect x="242" y="56" width="11" height="72" rx="2"/>
          <rect x="307" y="56" width="11" height="72" rx="2"/>
          <rect x="335" y="56" width="11" height="72" rx="2"/>
        </g>
        <!-- Arched Doorway -->
        <path d="M266 132V98C266 91 272 86 280 86C288 86 294 91 294 98V132H266Z" fill="#243B53"/>

        <!-- Stylized Campus Trees (Midnight Blue/Steel Palette) -->
        <circle cx="48" cy="104" r="26" fill="#486581"/>
        <circle cx="72" cy="114" r="20" fill="#627D98"/>
        <circle cx="510" cy="102" r="26" fill="#486581"/>
        <circle cx="484" cy="114" r="20" fill="#627D98"/>

        <!-- Foreground Curved Wave -->
        <path d="M0 128C160 116 390 140 560 124V150H0V128Z" fill="#D9EAFB" opacity="0.88"/>
      </svg>`;
  }

  /* Compact AI Robot Avatar for Chat Bubbles */
  function aiBotAvatar(size = 44) {
    return `
      <div class="ai-bot-avatar" style="width:${size}px;height:${size}px;">
        <svg viewBox="0 0 38 38" width="${Math.round(size * 0.72)}" height="${Math.round(size * 0.72)}" fill="none" xmlns="http://www.w3.org/2000/svg">
          <polygon points="19,3 8,8 19,13 30,8" fill="#243B53"/>
          <rect x="7" y="13" width="24" height="19" rx="7" fill="#243B53"/>
          <rect x="11" y="18" width="16" height="9" rx="4" fill="#FFFFFF"/>
          <circle cx="15.5" cy="22.5" r="2" fill="#243B53"/>
          <circle cx="22.5" cy="22.5" r="2" fill="#243B53"/>
          <path d="M4 20.5C4 19.67 4.67 19 5.5 19H7V26H5.5C4.67 26 4 25.33 4 24.5V20.5Z" fill="#486581"/>
          <path d="M31 19H32.5C33.33 19 34 19.67 34 20.5V24.5C34 25.33 33.33 26 32.5 26H31V19Z" fill="#486581"/>
        </svg>
      </div>`;
  }

  return {
    logoSvg,
    icon,
    loginWaveBackdrop,
    sidebarBottomWaves,
    greetingBannerArt,
    aiHeroWave,
    aiRobotIllustration,
    campusIllustration,
    aiBotAvatar,
  };
})();
}
export {};
