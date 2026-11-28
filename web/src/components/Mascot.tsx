'use client'

/** Renders the memecoin mascot. Falls back to a cute SVG cow when there's no image. */
export function Mascot({
  mascotImage,
  alt = 'Mascota',
  size = 240,
  float = false,
}: {
  mascotImage?: string | null
  alt?: string
  size?: number
  float?: boolean
}) {
  if (mascotImage) {
    return (
      <img
        src={mascotImage}
        alt={alt}
        width={size}
        height={size}
        style={{ width: size, height: size, objectFit: 'contain', borderRadius: 24 }}
      />
    )
  }

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role="img"
      aria-label={alt}
      className={float ? 'meme-float' : undefined}
    >
      <defs>
        <linearGradient id="cowBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFF5D6" />
          <stop offset="100%" stopColor="#FFE3A1" />
        </linearGradient>
        <linearGradient id="cowEars" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F6C86E" />
          <stop offset="100%" stopColor="#E0A54F" />
        </linearGradient>
      </defs>

      {/* Back ear */}
      <ellipse cx="150" cy="58" rx="22" ry="16" fill="url(#cowEars)" transform="rotate(18 150 58)" />
      {/* Head */}
      <ellipse cx="100" cy="96" rx="58" ry="52" fill="url(#cowBody)" />
      {/* Muzzle */}
      <ellipse cx="100" cy="116" rx="34" ry="26" fill="#FFD9A0" />
      {/* Nostrils / mouth */}
      <circle cx="90" cy="112" r="4.5" fill="#B4633A" />
      <circle cx="110" cy="112" r="4.5" fill="#B4633A" />
      <path d="M90 122 Q100 130 110 122" stroke="#B4633A" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* Eyes */}
      <circle cx="80" cy="86" r="10" fill="#0B2341" />
      <circle cx="120" cy="86" r="10" fill="#0B2341" />
      <circle cx="83" cy="83" r="3.2" fill="#ffffff" />
      <circle cx="123" cy="83" r="3.2" fill="#ffffff" />
      {/* Nose patch */}
      <path d="M100 52 Q120 44 132 62 Q118 60 100 60 Z" fill="#F6C86E" opacity="0.9" />
      {/* Forelock hair tuft */}
      <path
        d="M78 48 Q82 30 96 36 Q100 22 112 34 Q124 28 124 46"
        stroke="#C77D2E"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
      />
      {/* Horns */}
      <path d="M58 60 Q44 40 40 22" stroke="#F3E2C0" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M142 60 Q156 40 160 22" stroke="#F3E2C0" strokeWidth="9" fill="none" strokeLinecap="round" />
      {/* Left ear */}
      <ellipse cx="50" cy="58" rx="22" ry="16" fill="url(#cowEars)" transform="rotate(-18 50 58)" />
      {/* Ears inner */}
      <ellipse cx="50" cy="59" rx="12" ry="8" fill="#C77D2E" opacity="0.55" transform="rotate(-18 50 59)" />
      <ellipse cx="150" cy="59" rx="12" ry="8" fill="#C77D2E" opacity="0.55" transform="rotate(18 150 59)" />
      {/* Blush cheeks */}
      <circle cx="62" cy="100" r="9" fill="#FF9EA0" opacity="0.55" />
      <circle cx="138" cy="100" r="9" fill="#FF9EA0" opacity="0.55" />
      {/* Body */}
      <ellipse cx="100" cy="168" rx="64" ry="30" fill="#FFFFFF" stroke="#E9DCC6" strokeWidth="2" />
      {/* Cow spots on body */}
      <ellipse cx="78" cy="162" rx="14" ry="9" fill="#EFE3CD" />
      <ellipse cx="122" cy="170" rx="12" ry="8" fill="#EFE3CD" />
    </svg>
  )
}