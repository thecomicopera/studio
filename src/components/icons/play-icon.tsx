export function PlayIcon() {
    return (
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="grad-play" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
            <stop offset="0%" style={{stopColor: "hsl(var(--primary))", stopOpacity: 0.4}} />
            <stop offset="100%" style={{stopColor: "hsl(var(--primary))"}} />
          </radialGradient>
          <filter id="shadow-play" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceAlpha" stdDeviation="4"/>
            <feOffset dx="1" dy="2" result="offsetblur"/>
            <feComponentTransfer>
                <feFuncA type="linear" slope="0.3"/>
            </feComponentTransfer>
            <feMerge> 
                <feMergeNode/>
                <feMergeNode in="SourceGraphic"/> 
            </feMerge>
          </filter>
        </defs>
        <circle cx="20" cy="20" r="18" fill="url(#grad-play)" stroke="hsl(var(--primary-foreground))" strokeOpacity="0.2" strokeWidth="1" filter="url(#shadow-play)" />
        <path d="M16 12 L28 20 L16 28 Z" fill="hsl(var(--primary-foreground))" />
        <path d="M 20 2 A 18 18 0 0 0 2 20 A 18 18 0 0 0 20 38 A 18 18 0 0 0 38 20 A 18 18 0 0 0 20 2 M 20 3 A 17 17 0 0 1 37 20 A 17 17 0 0 1 20 37 A 17 17 0 0 1 3 20 A 17 17 0 0 1 20 3" fill="hsla(0,0%,100%,.3)"/>
        <ellipse cx="20" cy="12" rx="10" ry="4" fill="white" fill-opacity="0.3" />
      </svg>
    );
  }
  