interface IconProps {
  readonly className?: string;
}

export function PixelHeartIcon({ className = 'w-8 h-8' }: IconProps) {
  return (
    <svg
      viewBox="0 0 11 10"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={className}
    >
      <path
        d="M2 1H4V2H5V3H6V2H7V1H9V2H10V5H9V6H8V7H7V8H6V9H5V8H4V7H3V6H2V5H1V2H2V1Z"
        fill="#fc036b"
      />
      <rect x="2" y="2" width="1" height="1" fill="#ffffff" />
      <rect x="3" y="2" width="1" height="1" fill="#ffffff" fillOpacity="0.6" />
    </svg>
  );
}

export function PixelSparkleIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 9 9"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={className}
    >
      <rect x="4" y="0" width="1" height="9" fill="#fc036b" />
      <rect x="0" y="4" width="9" height="1" fill="#fc036b" />
      <rect x="3" y="3" width="3" height="3" fill="#ffffff" />
    </svg>
  );
}

export function PixelBadgeIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={className}
    >
      <rect x="3" y="1" width="4" height="1" fill="#fc036b" />
      <rect x="2" y="2" width="6" height="4" fill="#fc036b" />
      <rect x="4" y="3" width="2" height="2" fill="#000000" />
      <rect x="3" y="6" width="4" height="1" fill="#ffffff" />
      <rect x="3" y="7" width="1" height="2" fill="#fc036b" />
      <rect x="6" y="7" width="1" height="2" fill="#fc036b" />
    </svg>
  );
}

export function PixelSpeakerIcon({
  muted,
  className = 'w-5 h-5',
}: IconProps & { readonly muted: boolean }) {
  return (
    <svg
      viewBox="0 0 12 10"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={className}
    >
      <path d="M1 3H3L6 1V9L3 7H1V3Z" fill="currentColor" />
      {muted ? (
        <>
          <rect x="8" y="3" width="1" height="1" fill="#fc036b" />
          <rect x="10" y="3" width="1" height="1" fill="#fc036b" />
          <rect x="9" y="4" width="1" height="2" fill="#fc036b" />
          <rect x="8" y="6" width="1" height="1" fill="#fc036b" />
          <rect x="10" y="6" width="1" height="1" fill="#fc036b" />
        </>
      ) : (
        <>
          <rect x="8" y="3" width="1" height="4" fill="#fc036b" />
          <rect x="10" y="2" width="1" height="6" fill="#fc036b" />
        </>
      )}
    </svg>
  );
}
