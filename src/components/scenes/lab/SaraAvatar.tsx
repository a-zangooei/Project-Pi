import React from 'react';

export type SaraMood = 'curious' | 'thinking' | 'aha';

interface SaraAvatarProps {
  mood: SaraMood;
  size?: number;
}

/**
 * Minimal, expressive inline SVG portrait of Sara, the curious friend in the
 * conversational final challenge. Uses the project's calm dark-slate palette
 * with subtle sky/amber expression cues.
 */
export const SaraAvatar: React.FC<SaraAvatarProps> = ({ mood, size = 64 }) => {
  const ringColor =
    mood === 'aha' ? '#34D399' : mood === 'thinking' ? '#FBBF24' : '#38BDF8';

  return (
    <svg
      direction="ltr"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      {/* Background badge circle */}
      <circle cx="32" cy="32" r="30" fill="#0D1424" stroke={ringColor} strokeWidth="2" />

      {/* Hair silhouette */}
      <path
        d="M17 30C17 19.5 23.8 13 32 13C40.2 13 47 19.5 47 30V41C47 43 45.2 44.5 43.2 44.5H20.8C18.8 44.5 17 43 17 41V30Z"
        fill="#1E293B"
      />

      {/* Shoulders */}
      <path
        d="M16 55C18.5 47.5 24.6 44 32 44C39.4 44 45.5 47.5 48 55"
        fill="#1B2A44"
        stroke="#334155"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Face */}
      <circle cx="32" cy="31" r="12" fill="#F2DEC8" />

      {/* Soft swept fringe */}
      <path
        d="M20 29C22 21.8 27.6 18.5 34.8 19.2C39.4 19.6 42.6 22.8 43.8 27.5C39.8 24.4 34.4 23.6 28.5 25C25.2 25.8 22.4 27.2 20 29Z"
        fill="#1E293B"
      />

      {/* Eyebrows reflecting mood */}
      {mood === 'curious' && (
        <>
          <path d="M24.8 27.4C26 26.2 27.6 26 29 26.5" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M35 27.2C36.4 26.8 38 27 39.2 27.8" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {mood === 'thinking' && (
        <>
          <path d="M24.8 27.8L29.2 27.2" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M34.8 27.2L39.2 26.2" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
      {mood === 'aha' && (
        <>
          <path d="M24.8 26.5C26 25.2 27.8 25.2 29 26.5" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M35 26.5C36.2 25.2 38 25.2 39.2 26.5" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      <circle cx="27.2" cy="30.6" r="1.55" fill="#0F172A" />
      <circle cx="36.8" cy="30.6" r="1.55" fill="#0F172A" />

      {/* Mouth */}
      {mood === 'curious' && (
        <path
          d="M29 36.2C30.8 35.4 33.4 35.6 35 36.6"
          stroke="#0F172A"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {mood === 'thinking' && (
        <path
          d="M28.8 36.6C30.8 36.9 33 36.3 35.2 35.5"
          stroke="#0F172A"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      )}
      {mood === 'aha' && (
        <path
          d="M27.8 35.2C29.4 38.2 34.6 38.2 36.2 35.2"
          stroke="#0F172A"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};
