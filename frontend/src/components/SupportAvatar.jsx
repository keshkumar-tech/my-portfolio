/**
 * SupportAvatar - the friendly face on the chat launcher.
 *
 * The chat used to show a generic speech-bubble glyph, which reads as
 * "notifications" rather than "a person is here to help". This draws a small
 * support agent - headset, waving hand - so it is obvious at a glance that
 * someone is available to talk to.
 *
 * Drawn as inline SVG rather than an image file so it stays crisp at any size,
 * needs no extra network request, and the brand colours come from the gradient
 * behind it.
 */
export default function SupportAvatar({ size = 34, waving = true }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="overflow-visible"
    >
      {/* ----- waving hand (animated while idle) ----- */}
      {waving && (
        <g className="support-wave" style={{ transformOrigin: "52px 22px" }}>
          {/* forearm */}
          <rect x="48" y="18" width="5" height="12" rx="2.5" fill="#F2C9A0" />
          {/* palm */}
          <circle cx="52" cy="15" r="6.5" fill="#F7D5B0" />
          {/* fingers */}
          <rect x="47" y="6.5" width="3.4" height="8" rx="1.7" fill="#F7D5B0" />
          <rect x="51" y="5" width="3.4" height="9.5" rx="1.7" fill="#F7D5B0" />
          <rect x="55" y="6.5" width="3.4" height="8" rx="1.7" fill="#F7D5B0" />
        </g>
      )}

      {/* ----- headset band ----- */}
      <path
        d="M13 30a19 19 0 0 1 38 0"
        stroke="#1F2937"
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {/* ----- hair / back of head ----- */}
      <path
        d="M15 31c0-9.4 7.6-17 17-17s17 7.6 17 17v7c0 1.6-1.3 3-3 3H18c-1.7 0-3-1.4-3-3v-7Z"
        fill="#2B2B3C"
      />

      {/* ----- face ----- */}
      <rect x="19" y="21" width="26" height="24" rx="12" fill="#F7D5B0" />

      {/* ----- fringe ----- */}
      <path
        d="M19 30c0-7.7 5.8-14 13-14s13 6.3 13 14c-3.6-2.4-7.8-3.6-13-3.6S22.6 27.6 19 30Z"
        fill="#2B2B3C"
      />

      {/* ----- eyes ----- */}
      <circle cx="26.5" cy="32" r="2.1" fill="#1F2430" />
      <circle cx="37.5" cy="32" r="2.1" fill="#1F2430" />
      {/* eye shine */}
      <circle cx="27.2" cy="31.3" r="0.7" fill="#FFFFFF" />
      <circle cx="38.2" cy="31.3" r="0.7" fill="#FFFFFF" />

      {/* ----- friendly smile ----- */}
      <path
        d="M27.5 38.5c1.4 1.9 3.1 2.9 4.5 2.9s3.1-1 4.5-2.9"
        stroke="#B4583C"
        strokeWidth="1.9"
        strokeLinecap="round"
      />

      {/* ----- mic boom + earcups ----- */}
      <path
        d="M45 36c0 4.5-3.7 8-8.2 8"
        stroke="#1F2937"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="36.4" cy="44" r="2.3" fill="#1F2937" />

      {/* earcups */}
      <rect x="10.5" y="28" width="6.5" height="11" rx="3.2" fill="#374151" />
      <rect x="47" y="28" width="6.5" height="11" rx="3.2" fill="#374151" />

      {/* ----- collar / shoulders ----- */}
      <path
        d="M17 50.5c2.6-3.6 8-5.8 15-5.8s12.4 2.2 15 5.8v3.5c0 1.4-1.1 2.5-2.5 2.5h-25c-1.4 0-2.5-1.1-2.5-2.5v-3.5Z"
        fill="#4F46E5"
      />
      {/* shirt buttons */}
      <circle cx="32" cy="50.6" r="1.2" fill="#FFFFFF" opacity="0.85" />
      <circle cx="32" cy="55" r="1.2" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}
