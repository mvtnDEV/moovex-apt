import Svg, { Circle, Path, Rect } from "react-native-svg";
import type { ReactElement } from "react";
import { C } from "../theme";

export type IconName =
  | "scan" | "box" | "truck" | "map" | "check" | "x" | "alert" | "chevronRight" | "chevronLeft"
  | "phone" | "navigate" | "camera" | "logout" | "clock" | "layers" | "flag" | "list" | "pin"
  | "warehouse" | "user" | "flash" | "keyboard" | "route" | "refresh";

// Íconos propios de línea, 24×24, trazo 1.6
const PATHS: Record<IconName, (c: string) => ReactElement> = {
  scan: (c) => (
    <>
      <Path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" stroke={c} />
      <Path d="M4 12h16" stroke={c} />
    </>
  ),
  box: (c) => (
    <>
      <Path d="M12 3 20 7.5v9L12 21l-8-4.5v-9L12 3Z" stroke={c} strokeLinejoin="round" />
      <Path d="M4 7.5 12 12l8-4.5M12 12v9" stroke={c} strokeLinejoin="round" />
    </>
  ),
  truck: (c) => (
    <>
      <Path d="M3 6h11v10H3zM14 9h4l3 3.5V16h-7" stroke={c} strokeLinejoin="round" />
      <Circle cx="7" cy="17.5" r="1.8" stroke={c} fill={C.bg} />
      <Circle cx="17.5" cy="17.5" r="1.8" stroke={c} fill={C.bg} />
    </>
  ),
  map: (c) => <Path d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2-6-2ZM9 4v14M15 6v14" stroke={c} strokeLinejoin="round" />,
  check: (c) => <Path d="m5 12.5 4.5 4.5L19 7" stroke={c} strokeLinecap="round" strokeLinejoin="round" />,
  x: (c) => <Path d="M6 6l12 12M18 6 6 18" stroke={c} strokeLinecap="round" />,
  alert: (c) => (
    <>
      <Path d="M12 4 21 19.5H3L12 4Z" stroke={c} strokeLinejoin="round" />
      <Path d="M12 10v4.5" stroke={c} strokeLinecap="round" />
      <Circle cx="12" cy="17" r="0.6" fill={c} stroke={c} />
    </>
  ),
  chevronRight: (c) => <Path d="m9.5 6 6 6-6 6" stroke={c} strokeLinecap="round" strokeLinejoin="round" />,
  chevronLeft: (c) => <Path d="m14.5 6-6 6 6 6" stroke={c} strokeLinecap="round" strokeLinejoin="round" />,
  phone: (c) => (
    <Path
      d="M6.5 4h3l1.5 4-2 1.5a10 10 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 4.5 6a2 2 0 0 1 2-2Z"
      stroke={c}
      strokeLinejoin="round"
    />
  ),
  navigate: (c) => <Path d="M20 4 4 11l7 2 2 7 7-16Z" stroke={c} strokeLinejoin="round" />,
  camera: (c) => (
    <>
      <Path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4V8Z" stroke={c} strokeLinejoin="round" />
      <Circle cx="12" cy="13" r="3.5" stroke={c} />
    </>
  ),
  logout: (c) => <Path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" stroke={c} strokeLinecap="round" strokeLinejoin="round" />,
  clock: (c) => (
    <>
      <Circle cx="12" cy="12" r="8" stroke={c} />
      <Path d="M12 7.5V12l3 2" stroke={c} strokeLinecap="round" />
    </>
  ),
  layers: (c) => <Path d="m12 4 8 4-8 4-8-4 8-4ZM4 12l8 4 8-4M4 16l8 4 8-4" stroke={c} strokeLinejoin="round" />,
  flag: (c) => <Path d="M6 21V4M6 4h11l-2 4 2 4H6" stroke={c} strokeLinejoin="round" />,
  list: (c) => <Path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke={c} strokeLinecap="round" />,
  pin: (c) => (
    <>
      <Path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" stroke={c} strokeLinejoin="round" />
      <Circle cx="12" cy="10" r="2.3" stroke={c} />
    </>
  ),
  warehouse: (c) => (
    <>
      <Path d="M3 9.5 12 4l9 5.5V20H3V9.5Z" stroke={c} strokeLinejoin="round" />
      <Path d="M7 20v-7h10v7M7 16h10" stroke={c} />
    </>
  ),
  user: (c) => (
    <>
      <Circle cx="12" cy="8.5" r="3.5" stroke={c} />
      <Path d="M5 20a7 7 0 0 1 14 0" stroke={c} strokeLinecap="round" />
    </>
  ),
  flash: (c) => <Path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" stroke={c} strokeLinejoin="round" />,
  keyboard: (c) => (
    <>
      <Rect x="3" y="6" width="18" height="12" rx="2" stroke={c} />
      <Path d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M8 14h8" stroke={c} strokeLinecap="round" />
    </>
  ),
  route: (c) => (
    <>
      <Circle cx="6" cy="18" r="2.2" stroke={c} />
      <Circle cx="18" cy="6" r="2.2" stroke={c} />
      <Path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8" stroke={c} strokeLinecap="round" />
    </>
  ),
  refresh: (c) => <Path d="M19 8a7.5 7.5 0 1 0 1 5M19 3.5V8h-4.5" stroke={c} strokeLinecap="round" strokeLinejoin="round" />,
};

export function Icon({ name, size = 20, color = C.text, strokeWidth = 1.6 }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" strokeWidth={strokeWidth}>
      {PATHS[name](color)}
    </Svg>
  );
}

// Marca Moovex: la "M" como línea de ruta con dos paradas (igual que el panel)
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Rect width="32" height="32" rx="8" fill={C.surface} stroke={C.line2} strokeWidth={0.75} />
      <Path d="M7 21.5 12 11l4 6.4 4-6.4 5 10.5" fill="none" stroke={C.accent} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="7" cy="21.5" r="2" fill={C.accent} />
      <Circle cx="25" cy="21.5" r="2" fill={C.accent} />
    </Svg>
  );
}
