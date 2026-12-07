import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function ArrowLeftIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M19 12H5" />
      <path d="m12 19-7-7 7-7" />
    </Icon>
  );
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </Icon>
  );
}

export function CopyIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </Icon>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m20 6-11 11-5-5" />
    </Icon>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </Icon>
  );
}

export function SparklesIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
      <path d="M19 16v4M17 18h4" />
    </Icon>
  );
}

export function BoltIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M13 2 4.5 13.5H11l-1 8.5L19.5 10H13l0-8Z" />
    </Icon>
  );
}

export function TrophyIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 6H4a4 4 0 0 0 4 4M16 6h4a4 4 0 0 1-4 4M12 13v4M8 21h8M10 17h4" />
    </Icon>
  );
}

export function GavelIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m14 2 8 8M18 6l-4 4M10 10 2 18l4 4 8-8" />
      <path d="m8 12 4 4" />
    </Icon>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icon>
  );
}

export function DiceIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <circle cx="8" cy="8" r="1" />
      <circle cx="16" cy="8" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="8" cy="16" r="1" />
      <circle cx="16" cy="16" r="1" />
    </Icon>
  );
}

export function RobotIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <rect x="4" y="8" width="16" height="12" rx="3" />
      <path d="M12 8V4M8 2h8" />
      <path d="M9 13h.01M15 13h.01M9 17h6" />
    </Icon>
  );
}

export function CrownIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m3 7 4 4 5-7 5 7 4-4-2 12H5L3 7Z" />
    </Icon>
  );
}

export function RefreshIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
      <path d="M21 3v5h-5" />
    </Icon>
  );
}

export function UsersIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="9" cy="8" r="4" />
      <path d="M2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.8M22 21a6 6 0 0 0-3-5.2" />
    </Icon>
  );
}

export function SendIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m22 2-7 20-4-9-9-4 20-7Z" />
      <path d="M22 2 11 13" />
    </Icon>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

export function CoinIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 8v8M15 8v8M8 11h8M8 13h8" />
    </Icon>
  );
}

export function ShareIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
    </Icon>
  );
}

export function HomeIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m3 11 9-8 9 8" />
      <path d="M5 10v10h5v-6h4v6h5V10" />
    </Icon>
  );
}

export function ShieldIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 3 4.5 6v5.5c0 4.5 3 7.8 7.5 9.5 4.5-1.7 7.5-5 7.5-9.5V6L12 3Z" />
      <path d="m9 12 2 2 4-4" />
    </Icon>
  );
}

export function FlameIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 3c1.5 3.2-.5 4.6-1.7 6.1C9 10.8 8.2 12.1 8.2 14a3.8 3.8 0 0 0 7.6 0c0-1.6-.7-2.8-1.6-4.1" />
      <path d="M12 21a7 7 0 0 0 7-7c0-4.3-3.2-7.2-7-11-3.8 3.8-7 6.7-7 11a7 7 0 0 0 7 7Z" />
    </Icon>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function SwordIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m14.5 3.5 6 6L11 19l-6-6 9.5-9.5Z" />
      <path d="m5 13-2 2 6 6 2-2M15 8l1 1M7 21l-2-2" />
    </Icon>
  );
}

export function GamepadIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M7 8h10a5 5 0 0 1 4.8 6.4l-.9 3.1a2.2 2.2 0 0 1-3.7.8L15 16H9l-2.2 2.3a2.2 2.2 0 0 1-3.7-.8l-.9-3.1A5 5 0 0 1 7 8Z" />
      <path d="M8 11v4M6 13h4M16 12h.01M18 14h.01" />
    </Icon>
  );
}

export function MusicIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M9 18V5l10-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="16" cy="16" r="3" />
    </Icon>
  );
}

export function VolumeIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" />
    </Icon>
  );
}

export function VolumeXIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="m16 9 5 6M21 9l-5 6" />
    </Icon>
  );
}

export function MicIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <rect x="9" y="2.5" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3M8 21h8" />
    </Icon>
  );
}

export function MicOffIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="M15 9.5V5.5a3 3 0 0 0-5.8-1.1M9 9v2.5a3 3 0 0 0 4.6 2.6" />
      <path d="M5 11a7 7 0 0 0 10.6 6M19 11a7 7 0 0 1-.5 2.6" />
      <path d="M12 18v3M8 21h8" />
      <path d="m3 3 18 18" />
    </Icon>
  );
}

export function SkipIcon({ className }: IconProps) {
  return (
    <Icon className={className}>
      <path d="m5 4 10 8L5 20V4Z" />
      <path d="M19 4v16" />
    </Icon>
  );
}

