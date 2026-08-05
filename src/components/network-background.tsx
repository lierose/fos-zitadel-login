export function NetworkBackground() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="auth-network"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
    >
      <g className="auth-network-lines" fill="none" stroke="var(--auth-line)" strokeWidth="1.25">
        <path d="M0 92h72l74 74h118l86 86h112" />
        <path d="M0 206h168l50 50h132l78 78h92" />
        <path d="M0 340h114l66 66h132l74 74h88" />
        <path d="M0 520h104l54-54h138l88-88h114" />
        <path d="M0 704h144l76-76h126l92-92h88" />
        <path d="M1600 86h-82l-68 68h-112l-84 84h-104" />
        <path d="M1600 214h-164l-54 54h-130l-72 72h-98" />
        <path d="M1600 394h-120l-62 62h-128l-84 84h-108" />
        <path d="M1600 574h-94l-58-58h-136l-88-88h-100" />
        <path d="M1600 742h-150l-72-72h-124l-94-94h-90" />
        <path strokeDasharray="5 7" d="M58 606h126l52-52h116" />
        <path strokeDasharray="5 7" d="M1540 306h-124l-52 52h-112" />
      </g>
      <g fill="var(--auth-dot)">
        <circle cx="72" cy="92" r="4" />
        <circle cx="264" cy="166" r="4" />
        <circle cx="168" cy="206" r="4" />
        <circle cx="312" cy="406" r="4" />
        <circle cx="220" cy="628" r="4" />
        <circle cx="144" cy="704" r="4" />
        <circle cx="1518" cy="86" r="4" />
        <circle cx="1338" cy="154" r="4" />
        <circle cx="1436" cy="214" r="4" />
        <circle cx="1290" cy="456" r="4" />
        <circle cx="1378" cy="670" r="4" />
        <circle cx="1450" cy="742" r="4" />
      </g>
      <g fill="var(--auth-node)">
        <circle cx="146" cy="166" r="5" />
        <circle cx="180" cy="406" r="5" />
        <circle cx="220" cy="628" r="5" />
        <circle cx="1450" cy="154" r="5" />
        <circle cx="1418" cy="456" r="5" />
        <circle cx="1378" cy="670" r="5" />
      </g>
      <g fill="none" stroke="var(--auth-line-strong)" strokeWidth="2">
        <circle cx="114" cy="340" r="8" />
        <circle cx="1480" cy="394" r="8" />
        <circle cx="1254" cy="238" r="7" />
      </g>
    </svg>
  );
}
