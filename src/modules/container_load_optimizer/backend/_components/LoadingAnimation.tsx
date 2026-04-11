'use client'

export function ContainerLoadingAnimation() {
  return (
    <div className="py-20 flex flex-col items-center justify-center gap-4">
      <svg width="120" height="100" viewBox="0 0 120 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Big box — isometric style */}
        <polygon points="10,55 60,70 60,95 10,80" fill="#CBD5E1" />
        <polygon points="60,70 110,55 110,80 60,95" fill="#94A3B8" />
        <polygon points="10,55 60,40 110,55 60,70" fill="#E2E8F0" />
        <polyline points="10,55 60,40 110,55 60,70 10,55" stroke="#64748B" strokeWidth="1.5" fill="none" strokeLinejoin="round" />
        <line x1="60" y1="70" x2="60" y2="95" stroke="#64748B" strokeWidth="1.5" />
        <line x1="10" y1="55" x2="10" y2="80" stroke="#64748B" strokeWidth="1.5" />
        <line x1="110" y1="55" x2="110" y2="80" stroke="#64748B" strokeWidth="1.5" />
        <polyline points="10,80 60,95 110,80" stroke="#64748B" strokeWidth="1.5" fill="none" strokeLinejoin="round" />

        {/* Small box — drops in */}
        <g>
          <animateTransform
            attributeName="transform"
            attributeType="XML"
            type="translate"
            values="0,0; 0,0; 0,20; 0,20; 0,0"
            keyTimes="0; 0.15; 0.45; 0.7; 1"
            dur="2s"
            repeatCount="indefinite"
            calcMode="spline"
            keySplines="0 0 0.2 1; 0.4 0 0.6 1; 0 0 1 1; 0.4 0 1 1"
          />
          <animate
            attributeName="opacity"
            values="1; 1; 1; 0; 0; 1"
            keyTimes="0; 0.15; 0.55; 0.65; 0.85; 1"
            dur="2s"
            repeatCount="indefinite"
          />
          <polygon points="38,22 60,30 60,46 38,38" fill="#BFDBFE" />
          <polygon points="60,30 82,22 82,38 60,46" fill="#93C5FD" />
          <polygon points="38,22 60,14 82,22 60,30" fill="#DBEAFE" />
          <polyline points="38,22 60,14 82,22 60,30 38,22" stroke="#3B82F6" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
          <line x1="60" y1="30" x2="60" y2="46" stroke="#3B82F6" strokeWidth="1.2" />
          <line x1="38" y1="22" x2="38" y2="38" stroke="#3B82F6" strokeWidth="1.2" />
          <line x1="82" y1="22" x2="82" y2="38" stroke="#3B82F6" strokeWidth="1.2" />
          <polyline points="38,38 60,46 82,38" stroke="#3B82F6" strokeWidth="1.2" fill="none" strokeLinejoin="round" />
        </g>
      </svg>
      <p className="text-sm text-gray-400 animate-pulse">Loading analysis…</p>
    </div>
  )
}
