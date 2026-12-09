// Ilustrações vetoriais originais, locais e decorativas.
export const ICON_SHAPES = {
  bottle: <><rect x="24" y="22" width="32" height="43" rx="9"/><path d="M30 22V13h20v9"/><path d="M32 42h16M32 48h12"/></>,
  pump: <><rect x="23" y="28" width="34" height="37" rx="8"/><path d="M34 28V18h12v10M40 18V11h18v7M31 44h18M31 50h11"/></>,
  tube: <><path d="M22 14h36l-5 42H27z"/><rect x="27" y="56" width="26" height="10" rx="2"/><path d="M24 20h32M33 37h14M34 43h12"/></>,
  jar: <><rect x="17" y="30" width="46" height="32" rx="10"/><rect x="16" y="23" width="48" height="11" rx="4"/><path d="M30 45h20M34 51h12"/></>,
  lipstick: <><rect x="27" y="42" width="26" height="25" rx="4"/><path d="M31 42V22l18-10v30z"/><path d="M31 51h18"/></>,
  perfume: <><rect x="16" y="31" width="48" height="34" rx="11"/><rect x="30" y="10" width="20" height="12" rx="3"/><path d="M34 22v9m12-9v9"/><rect x="28" y="41" width="24" height="14" rx="3"/></>,
  dropper: <><rect x="25" y="32" width="30" height="33" rx="8"/><path d="M30 32V22h20v10M34 22V13a6 6 0 0 1 12 0v9"/><path d="M40 42s-6 7-6 10a6 6 0 0 0 12 0c0-3-6-10-6-10z"/></>,
  spray: <><rect x="26" y="27" width="28" height="39" rx="6"/><path d="M31 27V16h18v11M35 16v-6h10v6M34 43h12M34 49h9M56 15h6m-8-6 5-3m-5 15 5 3"/></>,
  wand: <><rect x="20" y="32" width="18" height="34" rx="5"/><path d="M24 32v-7h10v7M53 37V20"/><rect x="47" y="9" width="12" height="14" rx="3"/><path d="m53 37-3 9 6 2 1-10z"/></>,
  mascara: <><rect x="19" y="30" width="20" height="36" rx="5"/><path d="M24 39h10M53 28v26M48 54h10m-10 5h10m-10-10h10m-10-5h10"/><rect x="47" y="10" width="12" height="18" rx="3"/></>,
  stick: <><rect x="26" y="35" width="28" height="31" rx="4"/><path d="M30 35V22a10 10 0 0 1 20 0v13M27 50h26"/></>,
  compact: <><circle cx="40" cy="40" r="25"/><circle cx="40" cy="40" r="18"/><path d="M35 63h10"/></>,
  palette: <><rect x="12" y="20" width="56" height="42" rx="7"/><circle cx="27" cy="33" r="6"/><circle cx="51" cy="33" r="6"/><circle cx="27" cy="50" r="6"/><circle cx="51" cy="50" r="6"/></>,
  pencil: <><path d="m24 59 27-45 9 6-27 45-12 6zM24 59l9 6M47 21l9 6"/></>,
  polish: <><rect x="24" y="34" width="32" height="31" rx="7"/><path d="M32 34V12h16v22M33 46h14M33 52h10"/></>,
  sachet: <><rect x="20" y="12" width="40" height="55" rx="3"/><path d="M20 20h40M20 59h40"/><ellipse cx="40" cy="40" rx="12" ry="15"/><path d="M33 37h3m8 0h3M36 47h8"/></>,
  soap: <><rect x="16" y="27" width="48" height="32" rx="16"/><path d="M27 42h26"/><circle cx="25" cy="18" r="4"/><circle cx="40" cy="13" r="3"/></>,
  rollon: <><rect x="27" y="30" width="26" height="35" rx="9"/><path d="M29 30v-6a11 11 0 0 1 22 0v6M35 45h10"/></>,
  generic: <><rect x="20" y="19" width="40" height="46" rx="10"/><path d="M20 30h40"/><path d="M40 38c-12-9-18 9 0 18 18-9 12-27 0-18z"/></>,
}
export default function ProductIcon({ type = 'generic' }) {
  return <svg className="product-icon" viewBox="0 0 80 80" aria-hidden="true" focusable="false">
    <circle cx="40" cy="40" r="39" fill="#F2E5D2"/>
    <g fill="#F2D4DC" stroke="#743B52" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{ICON_SHAPES[type] ?? ICON_SHAPES.generic}</g>
  </svg>
}
