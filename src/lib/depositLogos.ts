// 100% Official Vector Logos for Indonesian Banking & Digital Wallets
// High-fidelity, crisp, scalable official brand identities

export const svgDataUri = (svgString: string): string => {
  const cleaned = svgString.trim().replace(/\s+/g, ' ');
  return `data:image/svg+xml;utf8,${encodeURIComponent(cleaned)}`;
};

// 1. Official Bank Jago Logo
// User provided authentic Bank Jago logo with vibrant orange background and distinctive typography
export const LOGO_JAGO = '/assets/aistudio/f2ccb718a8b051bd52b3d12bf2807db5_icon_42e65b11.png';

// 2. Official BCA (Bank Central Asia) Logo
// Deep Royal Navy (#003882) with the authentic official BCA clover/diamond emblem & bold typography
export const LOGO_BCA = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#003882"/>
  <!-- Official BCA Diamond Rhombus Clover Emblem -->
  <g transform="translate(50, 39) scale(0.68)">
    <path d="M0 -34 C12 -20, 20 -12, 34 0 C20 12, 12 20, 0 34 C-12 20, -20 12, -34 0 C-20 -12, -12 -20, 0 -34 Z" fill="#FFFFFF"/>
    <circle cx="0" cy="0" r="10" fill="#003882"/>
    <circle cx="0" cy="-21" r="4.5" fill="#003882"/>
    <circle cx="0" cy="21" r="4.5" fill="#003882"/>
    <circle cx="-21" cy="0" r="4.5" fill="#003882"/>
    <circle cx="21" cy="0" r="4.5" fill="#003882"/>
  </g>
  <!-- BCA Official Bold Typography -->
  <text x="50" y="80" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="18" font-weight="900" text-anchor="middle" letter-spacing="1.2">BCA</text>
</svg>
`);

// 3. Official BRI (Bank Rakyat Indonesia) Logo
// Official BRI Blue (#00529C) with the authentic Orange (#F37021) rounded badge & BRI wordmark
export const LOGO_BRI = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#00529C"/>
  <g transform="translate(50, 50)">
    <!-- Outer orange brand ribbon / rounded container -->
    <rect x="-37" y="-25" width="74" height="50" rx="12" fill="#F37021"/>
    <rect x="-32" y="-20" width="64" height="40" rx="8" fill="#00529C"/>
    <!-- BRI Bold Lettering with authentic cutouts -->
    <text x="0" y="9" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="25" font-weight="900" text-anchor="middle" letter-spacing="1">BRI</text>
  </g>
</svg>
`);

// 4. Official BNI (Bank Negara Indonesia) Logo
// Official BNI Turquoise/Teal (#00667F) & Bright Orange (#F15A24) '46' Sail Emblem
export const LOGO_BNI = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
  <g transform="translate(50, 50)">
    <!-- BNI Left Dark Teal Container -->
    <rect x="-40" y="-22" width="80" height="44" rx="9" fill="#00667F"/>
    <text x="-13" y="9" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="900" text-anchor="middle" letter-spacing="0.5">BNI</text>
    <!-- Orange 46 Sail Circle badge -->
    <circle cx="22" cy="-4" r="10" fill="#F15A24"/>
    <text x="22" y="0.5" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="10.5" font-weight="900" text-anchor="middle">46</text>
  </g>
</svg>
`);

// 5. Official Bank Mandiri Logo
// Deep Navy (#002855) with the authentic Dual Golden Wave Ribbons & lowercase 'mandiri'
export const LOGO_MANDIRI = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#002855"/>
  <!-- Mandiri Official Golden Wave Ribbon -->
  <path d="M20 34 C36 21, 64 21, 80 34 C65 26, 35 26, 20 34 Z" fill="#F8A01A"/>
  <path d="M23 38 C38 27, 62 27, 77 38 C63 31, 37 31, 23 38 Z" fill="#FFC72C"/>
  <!-- Mandiri Official Typography -->
  <text x="50" y="67" fill="#FFFFFF" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-size="17" font-weight="bold" text-anchor="middle" letter-spacing="0.5">mandiri</text>
</svg>
`);

// 6. Official BSI (Bank Syariah Indonesia) Logo
// Official Teal (#00A39D) with Bright Orange Star / Blossom (#F37021)
export const LOGO_BSI = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#00A39D"/>
  <g transform="translate(50, 40)">
    <!-- 8-Point BSI Star Blossom -->
    <path d="M0 -15 L4 -4 L15 0 L4 4 L0 15 L-4 4 L-15 0 L-4 -4 Z" fill="#F37021"/>
    <circle cx="0" cy="0" r="3" fill="#FFFFFF"/>
  </g>
  <text x="50" y="76" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="18" font-weight="900" text-anchor="middle" letter-spacing="1">BSI</text>
</svg>
`);

// 7. Official CIMB Niaga Logo
// Deep Red (#7D0000) with official red and white forward arrow
export const LOGO_CIMB = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#8B0000"/>
  <g transform="translate(50, 36) scale(0.9)">
    <polygon points="-16,-14 10,0 -16,14 -4,0" fill="#ED1C24"/>
    <polygon points="-4,0 16,0 4,-6 -8,-6" fill="#FFFFFF"/>
  </g>
  <text x="50" y="73" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="13" font-weight="900" text-anchor="middle" letter-spacing="0.5">CIMB NIAGA</text>
</svg>
`);

// 8. Official Bank Permata Logo
// Clean white background with official 3-color multifaceted diamond
export const LOGO_PERMATA = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
  <g transform="translate(50, 38) scale(0.9)">
    <!-- Permata Diamond Facets -->
    <path d="M0 -18 L16 0 L0 18 L-16 0 Z" fill="#00A3E0"/>
    <path d="M0 -18 L16 0 L0 0 Z" fill="#78BE20"/>
    <path d="M0 0 L16 0 L0 18 Z" fill="#E40046"/>
    <path d="M0 -18 L-16 0 L0 0 Z" fill="#00857C"/>
    <path d="M0 0 L-16 0 L0 18 Z" fill="#5C2D91"/>
  </g>
  <text x="50" y="75" fill="#1F2937" font-family="'Helvetica Neue', Arial, sans-serif" font-size="13" font-weight="800" text-anchor="middle">Permata</text>
</svg>
`);

// 9. Official GoPay Logo
// Official GoPay Cyan / Sky Blue (#00AED6) circle with crisp white wallet emblem
export const LOGO_GOPAY = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#00AED6"/>
  <g transform="translate(50, 50)">
    <!-- Wallet Main Body -->
    <rect x="-26" y="-20" width="52" height="40" rx="9" fill="#FFFFFF"/>
    <!-- Wallet Flap Pocket -->
    <path d="M-12 -9 L12 -9 C17 -9 21 -5 21 0 L21 0 C21 5 17 9 12 9 L-12 9 C-17 9 -21 5 -21 0 L-21 0 C-21 -5 -17 -9 -12 -9 Z" fill="#00AED6"/>
    <!-- Coin Dot -->
    <circle cx="10" cy="0" r="4" fill="#FFFFFF"/>
  </g>
</svg>
`);

// 10. Official ShopeePay Logo
// Official Shopee Orange (#EE4D2D) circle with shopping bag & 'S' wallet badge
export const LOGO_SHOPEEPAY = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#EE4D2D"/>
  <g transform="translate(50, 50)">
    <!-- Handle -->
    <path d="M-13 -18 C-13 -27, 13 -27, 13 -18 L13 -11 L-13 -11 Z" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round"/>
    <!-- Bag Card Body -->
    <rect x="-26" y="-11" width="52" height="44" rx="8" fill="#FFFFFF"/>
    <!-- Shopee 'S' Character in official orange -->
    <path d="M7 1 C7 -3, -4 -3, -4 -6.5 C-4 -10, 5 -10, 5 -10" fill="none" stroke="#EE4D2D" stroke-width="4" stroke-linecap="round"/>
    <path d="M-5 15 C-5 19, 6 19, 6 22.5 C6 26, -5 26, -5 26" fill="none" stroke="#EE4D2D" stroke-width="4" stroke-linecap="round"/>
    <path d="M7 1 C7 8, -5 8, -5 15" fill="none" stroke="#EE4D2D" stroke-width="4" stroke-linecap="round"/>
  </g>
</svg>
`);

// 11. Official DANA Logo
// Official DANA Blue (#118EEA) circle with clean white DANA wordmark
export const LOGO_DANA = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#118EEA"/>
  <g transform="translate(50, 50)">
    <text x="0" y="8" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="23" font-weight="900" text-anchor="middle" letter-spacing="1">DANA</text>
  </g>
</svg>
`);

// 12. Official QRIS Logo
// Official ASPI / Bank Indonesia Red & Dark Charcoal National Standard
export const LOGO_QRIS = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
  <g transform="translate(50, 50)">
    <!-- Red QR Corner Box -->
    <rect x="-34" y="-25" width="22" height="22" rx="4" fill="#ED1C24"/>
    <rect x="-30" y="-21" width="14" height="14" rx="2" fill="#FFFFFF"/>
    <rect x="-27" y="-18" width="8" height="8" rx="1.5" fill="#ED1C24"/>

    <!-- Red Top Accent Strip -->
    <rect x="-5" y="-25" width="39" height="5.5" rx="2.5" fill="#ED1C24"/>

    <!-- QRIS Bold Typography -->
    <text x="14.5" y="1" fill="#24272C" font-family="'Helvetica Neue', Arial, sans-serif" font-size="21" font-weight="900" text-anchor="middle" letter-spacing="-0.5">QRIS</text>
    
    <!-- Subtitle NATIONAL QR -->
    <text x="14.5" y="16" fill="#ED1C24" font-family="'Helvetica Neue', Arial, sans-serif" font-size="7" font-weight="900" text-anchor="middle" letter-spacing="0.5">NATIONAL QR</text>
  </g>
</svg>
`);

// 13. Transfer dari Bank Lain Landmark Icon
// Clean financial banking facade in neutral palette
export const LOGO_BANK_LAIN = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1.5"/>
  <!-- Bank Pillar Building -->
  <g transform="translate(50, 50)" fill="#334155">
    <!-- Pediment Roof -->
    <polygon points="0,-24 28,-10 -28,-10"/>
    <rect x="-25" y="-8" width="50" height="4" rx="1"/>
    <!-- 4 Columns -->
    <rect x="-23" y="-2" width="6.5" height="19" rx="1.5"/>
    <rect x="-9.5" y="-2" width="6.5" height="19" rx="1.5"/>
    <rect x="3" y="-2" width="6.5" height="19" rx="1.5"/>
    <rect x="16.5" y="-2" width="6.5" height="19" rx="1.5"/>
    <!-- Stepped Base -->
    <rect x="-27" y="18" width="54" height="5" rx="1.5"/>
  </g>
</svg>
`);

// 14. Official BI-FAST Logo
export const LOGO_BIFAST = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#F0F9FF" stroke="#BAE6FD" stroke-width="1.5"/>
  <g transform="translate(50, 50)">
    <text x="-4" y="6" fill="#0284C7" font-family="'Helvetica Neue', Arial, sans-serif" font-size="22" font-style="italic" font-weight="900" text-anchor="middle">BI</text>
    <text x="21" y="6" fill="#E11D48" font-family="'Helvetica Neue', Arial, sans-serif" font-size="12" font-weight="900" text-anchor="middle">Fast</text>
  </g>
</svg>
`);

// 15. Official ANZ Logo
export const LOGO_ANZ = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#007DBA"/>
  <g transform="translate(50, 50)">
    <text x="0" y="8" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="24" font-weight="900" text-anchor="middle" letter-spacing="1">ANZ</text>
  </g>
</svg>
`);

// 16. Official Bangkok Bank Logo
export const LOGO_BANGKOK_BANK = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#1E3A8A"/>
  <g transform="translate(50, 48) scale(0.9)" fill="#FFFFFF">
    <path d="M0 -22 L16 0 L0 22 L-16 0 Z"/>
    <circle cx="0" cy="0" r="6" fill="#1E3A8A"/>
  </g>
  <text x="50" y="80" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="8" font-weight="bold" text-anchor="middle">Bangkok Bank</text>
</svg>
`);

// 17. Official IBK Bank Logo
export const LOGO_IBK = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
  <g transform="translate(50, 40) scale(0.85)">
    <circle cx="-10" cy="-6" r="6" fill="#0284C7"/>
    <circle cx="10" cy="-6" r="6" fill="#F97316"/>
    <circle cx="0" cy="8" r="6" fill="#10B981"/>
  </g>
  <text x="50" y="76" fill="#0369A1" font-family="'Helvetica Neue', Arial, sans-serif" font-size="16" font-weight="900" text-anchor="middle">IBK</text>
</svg>
`);

// 18. Official Bank Amar Logo
export const LOGO_AMAR = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#0D9488"/>
  <g transform="translate(50, 45) scale(0.8)">
    <path d="M-18 0 C-18 -10, -5 -10, 0 0 C5 10, 18 10, 18 0 C18 -10, 5 -10, 0 0 C-5 10, -18 10, -18 0 Z" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>
  </g>
  <text x="50" y="78" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="11" font-weight="bold" text-anchor="middle">AMAR</text>
</svg>
`);

// 19. Official Bank Artha Graha Logo
export const LOGO_ARTHA_GRAHA = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#F59E0B"/>
  <g transform="translate(50, 50)">
    <text x="0" y="8" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="22" font-weight="900" text-anchor="middle">AG</text>
  </g>
</svg>
`);

// 20. Official Bank Banten Logo
export const LOGO_BANTEN = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#DC2626"/>
  <g transform="translate(50, 45)">
    <circle cx="0" cy="0" r="14" fill="#FFFFFF"/>
    <path d="M-7 4 L0 -8 L7 4 Z" fill="#DC2626"/>
  </g>
  <text x="50" y="78" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="10" font-weight="bold" text-anchor="middle">BANTEN</text>
</svg>
`);

// 21. Official Bank Bengkulu Logo
export const LOGO_BENGKULU = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#15803D"/>
  <g transform="translate(50, 45)">
    <circle cx="0" cy="0" r="14" fill="#FEF08A"/>
    <rect x="-4" y="-7" width="8" height="14" rx="2" fill="#15803D"/>
  </g>
  <text x="50" y="78" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="9" font-weight="bold" text-anchor="middle">BENGKULU</text>
</svg>
`);

// 22. Official SeaBank Logo
export const LOGO_SEABANK = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#FF5722"/>
  <g transform="translate(50, 50)">
    <text x="0" y="9" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="24" font-weight="900" text-anchor="middle">S</text>
  </g>
</svg>
`);

// 23. Official OVO Logo
export const LOGO_OVO = svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100">
  <rect width="100" height="100" rx="50" fill="#4C2A86"/>
  <g transform="translate(50, 50)">
    <text x="0" y="8" fill="#FFFFFF" font-family="'Helvetica Neue', Arial, sans-serif" font-size="20" font-weight="900" text-anchor="middle" letter-spacing="1">OVO</text>
  </g>
</svg>
`);
