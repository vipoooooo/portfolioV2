import React from "react";

const Icon: React.FC<React.PropsWithChildren> = ({ children }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const HammerIcon = () => (
  <Icon>
    <path d="M4 4.5h10.5v4.6H4z" fill="currentColor" />
    <path d="M9.3 9.5V17" strokeWidth="2.4" />
  </Icon>
);

export const BallIcon = () => (
  <Icon>
    <circle cx="10" cy="10" r="7.2" />
    <path d="M9 6.6h.01M12.4 7.2h.01M10.2 9.8h.01" strokeWidth="2.2" />
  </Icon>
);

export const FeatherIcon = () => (
  <Icon>
    <path d="M16.6 3.4c-3-1.2-7 .2-9.2 2.8-1.7 2-1.9 4.3-1.5 7 2.7.4 5 .1 7-1.6 2.5-2.2 4.2-5.4 3.7-8.2Z" />
    <path d="M12.4 7.6 3.4 16.6" />
  </Icon>
);

export const HandIcon = () => (
  <Icon>
    <path d="M6.3 11V5.4a1.2 1.2 0 0 1 2.4 0V9.2 3.9a1.2 1.2 0 0 1 2.4 0v5.3-4.3a1.2 1.2 0 0 1 2.4 0v5-2.6a1.2 1.2 0 0 1 2.4 0v5c0 3-2 5-4.8 5-2.3 0-3.6-.9-4.7-2.7L4 11.9c-.8-1.4 1-2.5 2-1.3Z" />
  </Icon>
);

export const MoonIcon = () => (
  <Icon>
    <path d="M16.2 11.8A6.8 6.8 0 1 1 8.2 3.8a5.4 5.4 0 0 0 8 8Z" />
  </Icon>
);

export const ResetIcon = () => (
  <Icon>
    <path d="M4.2 8.1A6.3 6.3 0 1 1 3.7 11.4" />
    <path d="M3.8 3.9v4.3h4.3" />
  </Icon>
);

export const ShakeIcon = () => (
  <Icon>
    <rect x="6.5" y="3.5" width="7" height="13" rx="1.8" />
    <path d="M3.6 7.5v5M16.4 7.5v5" />
  </Icon>
);

export const SoundIcon: React.FC<{ muted: boolean }> = ({ muted }) => (
  <Icon>
    <path d="M3 7.8v4.4h2.8L9.8 16V4L5.8 7.8Z" fill="currentColor" />
    <path d={muted ? "m13 8 4 4m0-4-4 4" : "M13 7.4a3.8 3.8 0 0 1 0 5.2M15.3 5a7 7 0 0 1 0 10"} />
  </Icon>
);
