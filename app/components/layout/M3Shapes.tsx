import React from "react";

interface ScallopedBadgeProps {
  className?: string;
  children?: React.ReactNode;
}

/**
 * Material 3 Expressive 12-sided scalloped / cookie badge shape.
 */
export const ScallopedBadge: React.FC<ScallopedBadgeProps> = ({
  className = "w-14 h-14",
  children,
}) => (
  <div className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full fill-current"
    >
      <path d="M50 3C55.4 3 59.3 8.1 64.4 9.7C69.5 11.4 75.7 9.6 80 12.8C84.3 15.9 84.5 22.3 87.6 26.6C90.8 30.9 96.2 34.4 97.9 39.5C99.5 44.6 95.8 49.8 95.8 55.2C95.8 60.6 99.5 65.8 97.9 70.9C96.2 76 90.8 79.5 87.6 83.8C84.5 88.1 84.3 94.5 80 97.6C75.7 100.8 69.5 99 64.4 100.7C59.3 102.3 55.4 107.4 50 107.4C44.6 107.4 40.7 102.3 35.6 100.7C30.5 99 24.3 100.8 20 97.6C15.7 94.5 15.5 88.1 12.4 83.8C9.2 79.5 3.8 76 2.1 70.9C0.5 65.8 4.2 60.6 4.2 55.2C4.2 49.8 0.5 44.6 2.1 39.5C3.8 34.4 9.2 30.9 12.4 26.6C15.5 22.3 15.7 15.9 20 12.8C24.3 9.6 30.5 11.4 35.6 9.7C40.7 8.1 44.6 3 50 3Z" transform="translate(0 -5.2)" />
    </svg>
    <div className="relative z-10 flex items-center justify-center">{children}</div>
  </div>
);

interface WavyDividerProps {
  className?: string;
}

/**
 * Material 3 Expressive wavy section divider inspired by M3 wavy progress indicator.
 */
export const WavyDivider: React.FC<WavyDividerProps> = ({ className = "" }) => (
  <div className={`w-full overflow-hidden py-4 ${className}`} aria-hidden="true">
    <svg
      viewBox="0 0 1200 20"
      fill="none"
      preserveAspectRatio="none"
      className="w-full h-4 text-md-outline-variant/65"
    >
      <path
        d="M0 10 Q 15 2, 30 10 T 60 10 T 90 10 T 120 10 T 150 10 T 180 10 T 210 10 T 240 10 T 270 10 T 300 10 T 330 10 T 360 10 T 390 10 T 420 10 T 450 10 T 480 10 T 510 10 T 540 10 T 570 10 T 600 10 T 630 10 T 660 10 T 690 10 T 720 10 T 750 10 T 780 10 T 810 10 T 840 10 T 870 10 T 900 10 T 930 10 T 960 10 T 990 10 T 1020 10 T 1050 10 T 1080 10 T 1110 10 T 1140 10 T 1170 10 T 1200 10"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  </div>
);
