import React, { useEffect, useState } from 'react';

const SPLASH_SESSION_KEY = 'khanaval_splash_seen_v1';

/**
 * Session-gated frosted glass splash overlay (~1.4s).
 * Respects `prefers-reduced-motion` and exits with a smooth crossfade.
 */
export const SplashScreen: React.FC = () => {
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem(SPLASH_SESSION_KEY);
    } catch {
      return false;
    }
  });
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const fadeDelay = prefersReduced ? 350 : 1080;
    const hideDelay = prefersReduced ? 550 : 1420;

    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, fadeDelay);

    const hideTimer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
      setVisible(false);
    }, hideDelay);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading Khanaval"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#FAF6F0]/92 backdrop-blur-2xl transition-opacity duration-350 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle terracotta & sage ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-[#C85A32]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-[#5C7363]/15 blur-3xl"
      />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        {/* Thali-pin logo with animated 10 km drawing ring */}
        <div className="relative flex h-36 w-36 items-center justify-center animate-splash-logo">
          <span
            aria-hidden="true"
            className="absolute inset-2 rounded-full bg-[#C85A32]/12 animate-pulse-ring"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 144 144"
            className="absolute inset-0 h-full w-full -rotate-90"
          >
            <circle
              cx="72"
              cy="72"
              r="65"
              fill="none"
              stroke="rgba(200, 90, 50, 0.14)"
              strokeWidth="2.5"
            />
            <circle
              cx="72"
              cy="72"
              r="65"
              fill="none"
              stroke="#C85A32"
              strokeWidth="3"
              strokeLinecap="round"
              className="animate-splash-ring"
            />
          </svg>

          <div className="relative h-24 w-24 rounded-full p-1.5 glass-surface-strong shadow-glass-lg">
            <img
              src="/khanaval-logo.jpg"
              alt="Khanaval thali location pin logo"
              className="h-full w-full rounded-full object-cover"
            />
          </div>

          <span className="absolute -bottom-1 rounded-full bg-[#5C7363] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-white shadow-sm">
            10 km
          </span>
        </div>

        {/* Wordmark & Tagline */}
        <div className="mt-5 animate-splash-text">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1C19]">
            Khanaval
          </h1>
          <p className="mt-1.5 text-sm sm:text-base font-medium text-[#6B635B]">
            Aaj ka menu, 10 km ke andar.
          </p>
        </div>
      </div>
    </div>
  );
};
