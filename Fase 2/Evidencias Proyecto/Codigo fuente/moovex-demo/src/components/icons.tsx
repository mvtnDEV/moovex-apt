import { SVGProps } from "react";

/**
 * Set propio de iconos — trazo 1.6, grilla de 24, terminaciones redondas.
 * Se dibujan a mano para no depender de una librería genérica.
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 18, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconInbox = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 13.5V6.8A2.3 2.3 0 0 1 5.8 4.5h12.4a2.3 2.3 0 0 1 2.3 2.3v6.7" />
    <path d="M3.5 13.5h4l1.3 2.4h6.4l1.3-2.4h4v3.7a2.3 2.3 0 0 1-2.3 2.3H5.8a2.3 2.3 0 0 1-2.3-2.3z" />
  </Svg>
);

export const IconPulse = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.8 12h3.4l2-5.4 3.4 10.8 2.2-7 1.6 3.4h5.8" />
  </Svg>
);

export const IconStore = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 9.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9.5" />
    <path d="M3.2 9.5 5 4.6A1 1 0 0 1 5.9 4h12.2a1 1 0 0 1 .9.6l1.8 4.9" />
    <path d="M9.6 20v-5.4h4.8V20" />
  </Svg>
);

export const IconBars = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20V13.4" />
    <path d="M9.3 20V7.6" />
    <path d="M14.7 20v-9" />
    <path d="M20 20V4.5" />
  </Svg>
);

export const IconReceipt = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5.5 3.5h13v17l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5z" />
    <path d="M9 8.5h6M9 12.5h6M9 16h3.5" />
  </Svg>
);

export const IconSearch = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="10.8" cy="10.8" r="6.3" />
    <path d="m15.6 15.6 4 4" />
  </Svg>
);

export const IconRoute = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="5.5" cy="6" r="2.3" />
    <circle cx="18.5" cy="18" r="2.3" />
    <path d="M7.8 6h6.4a3.2 3.2 0 0 1 0 6.4H9.8a3.2 3.2 0 0 0 0 6.4h6.4" />
  </Svg>
);

export const IconArrowIntoBox = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5v9" />
    <path d="m8.4 9.3 3.6 3.6 3.6-3.6" />
    <path d="M4.5 15.5v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />
  </Svg>
);

export const IconPrinter = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 8.5V4h10v4.5" />
    <path d="M7 17H5.2A1.7 1.7 0 0 1 3.5 15.3v-4.6A2.2 2.2 0 0 1 5.7 8.5h12.6a2.2 2.2 0 0 1 2.2 2.2v4.6A1.7 1.7 0 0 1 18.8 17H17" />
    <path d="M7 13.5h10V20H7z" />
  </Svg>
);

export const IconDownload = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.8v10.4" />
    <path d="m7.9 10.4 4.1 4.1 4.1-4.1" />
    <path d="M4.5 19.5h15" />
  </Svg>
);

export const IconCheck = (p: IconProps) => (
  <Svg {...p}>
    <path d="m4.5 12.6 4.7 4.6L19.5 6.8" />
  </Svg>
);

export const IconWarning = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4.2 2.8 19.8h18.4z" />
    <path d="M12 10v4.1" />
    <circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
  </Svg>
);

export const IconCamera = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3.5 8.8h3.1l1.5-2.3h7.8l1.5 2.3h3.1v9.4a1.3 1.3 0 0 1-1.3 1.3H4.8a1.3 1.3 0 0 1-1.3-1.3z" />
    <circle cx="12" cy="13.4" r="3.2" />
  </Svg>
);

export const IconCopy = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 9.3h9.2a1.3 1.3 0 0 1 1.3 1.3v9.1a1.3 1.3 0 0 1-1.3 1.3H9a1.3 1.3 0 0 1-1.3-1.3v-9.1A1.3 1.3 0 0 1 9 9.3z" />
    <path d="M15.4 6.5V4.3A1.3 1.3 0 0 0 14.1 3H5a1.3 1.3 0 0 0-1.3 1.3v9.1A1.3 1.3 0 0 0 5 14.7h2.2" />
  </Svg>
);

export const IconChevronLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="m14.2 5.5-6.4 6.5 6.4 6.5" />
  </Svg>
);

export const IconChevronRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="m9.8 5.5 6.4 6.5-6.4 6.5" />
  </Svg>
);

export const IconArrowLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19.5 12h-15" />
    <path d="m10 5.6-6.4 6.4 6.4 6.4" />
  </Svg>
);

export const IconArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4.5 12h15" />
    <path d="m14 5.6 6.4 6.4-6.4 6.4" />
  </Svg>
);

export const IconMenu = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16M4 12h16M4 17h10" />
  </Svg>
);

export const IconClose = (p: IconProps) => (
  <Svg {...p}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
);

export const IconClock = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.3" />
    <path d="M12 7.3V12l3.2 2" />
  </Svg>
);

export const IconPin = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 21c4-4.4 6-7.6 6-10.2A6 6 0 0 0 6 10.8C6 13.4 8 16.6 12 21z" />
    <circle cx="12" cy="10.6" r="2.2" />
  </Svg>
);

export const IconSliders = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 8h9M17 8h3M4 16h3M11 16h9" />
    <circle cx="15" cy="8" r="2.1" />
    <circle cx="9" cy="16" r="2.1" />
  </Svg>
);

export const IconLogout = (p: IconProps) => (
  <Svg {...p}>
    <path d="M14.5 4.5h3.2A1.8 1.8 0 0 1 19.5 6.3v11.4a1.8 1.8 0 0 1-1.8 1.8h-3.2" />
    <path d="M10 8.2 6 12l4 3.8" />
    <path d="M6 12h8.5" />
  </Svg>
);

export const IconQr = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z" />
    <path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5z" />
  </Svg>
);

export const IconPhone = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8.3 3.8H5.9A2.1 2.1 0 0 0 3.8 6c0 8 6.2 14.2 14.2 14.2a2.1 2.1 0 0 0 2.2-2.1v-2.4l-4.3-1.6-1.9 2.2a14.6 14.6 0 0 1-6.3-6.3l2.2-1.9z" />
  </Svg>
);

export const IconBox = (p: IconProps) => (
  <Svg {...p}>
    <path d="m12 3.4 8 4.1v9l-8 4.1-8-4.1v-9z" />
    <path d="m4 7.5 8 4.1 8-4.1" />
    <path d="M12 11.6v9" />
  </Svg>
);

export const IconMap = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 5 3.5 7v12L9 17l6 2 5.5-2V5L15 7z" />
    <path d="M9 5v12M15 7v12" />
  </Svg>
);

export const IconBell = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" />
    <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
  </Svg>
);

export const IconCommand = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 9V6.5A2.5 2.5 0 1 0 6.5 9H9zm0 0h6m-6 0v6m6-6V6.5A2.5 2.5 0 1 1 17.5 9H15zm0 0v6m0 0h2.5a2.5 2.5 0 1 1-2.5 2.5V15zm0 0H9m0 0H6.5A2.5 2.5 0 1 0 9 17.5V15z" />
  </Svg>
);
