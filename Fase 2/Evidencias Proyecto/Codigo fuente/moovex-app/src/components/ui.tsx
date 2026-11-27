import { router } from "expo-router";
import type { ReactNode } from "react";
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, Rect } from "react-native-svg";
import { C, F, PAD, R } from "../theme";
import { Icon, type IconName } from "./icons";

const GRAIN = require("../../assets/grain.png");

// ── Texto ──
type Variant = "display" | "title" | "h2" | "body" | "small" | "label" | "mono" | "monoBig" | "counter";
const V: Record<Variant, TextStyle> = {
  counter: { fontFamily: F.monoMedium, fontSize: 92, lineHeight: 96, letterSpacing: -4, color: C.text },
  display: { fontFamily: F.semibold, fontSize: 34, lineHeight: 38, letterSpacing: -1, color: C.text },
  title: { fontFamily: F.semibold, fontSize: 24, lineHeight: 29, letterSpacing: -0.6, color: C.text },
  h2: { fontFamily: F.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, color: C.text },
  body: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: C.text2 },
  small: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: C.muted },
  label: { fontFamily: F.medium, fontSize: 11, lineHeight: 14, letterSpacing: 1.3, textTransform: "uppercase", color: C.faint },
  mono: { fontFamily: F.mono, fontSize: 13, lineHeight: 18, color: C.text2 },
  monoBig: { fontFamily: F.monoMedium, fontSize: 30, lineHeight: 34, letterSpacing: -1, color: C.text },
};

export function T({ v = "body", style, children, numberOfLines }: { v?: Variant; style?: StyleProp<TextStyle>; children: ReactNode; numberOfLines?: number }) {
  return (
    <Text style={[V[v], style]} numberOfLines={numberOfLines}>
      {children}
    </Text>
  );
}

// ── Barra de estado falsa: solo en web, para que las capturas parezcan del teléfono ──
function hora() {
  if (Platform.OS !== "web" || typeof window === "undefined") return "9:41";
  return new URLSearchParams(window.location.search).get("hora") ?? "9:41";
}

export function FakeStatusBar() {
  if (Platform.OS !== "web") return null;
  return (
    <View style={s.status}>
      <Text style={s.statusTime}>{hora()}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Svg width={18} height={12} viewBox="0 0 18 12">
          {[0, 1, 2, 3].map((i) => (
            <Rect key={i} x={i * 4.6} y={9 - i * 2.8} width={3.2} height={3 + i * 2.8} rx={0.8} fill={C.text} />
          ))}
        </Svg>
        <Svg width={16} height={12} viewBox="0 0 16 12">
          <Path d="M8 11.2 5.6 8.7a3.4 3.4 0 0 1 4.8 0L8 11.2Z" fill={C.text} />
          <Path d="M3.4 6.5a6.5 6.5 0 0 1 9.2 0l-1.3 1.3a4.6 4.6 0 0 0-6.6 0L3.4 6.5Z" fill={C.text} />
          <Path d="M1.2 4.3a9.6 9.6 0 0 1 13.6 0l-1.3 1.3a7.8 7.8 0 0 0-11 0L1.2 4.3Z" fill={C.text} />
        </Svg>
        <Svg width={27} height={13} viewBox="0 0 27 13">
          <Rect x={0.5} y={0.5} width={23} height={12} rx={3.5} stroke={C.text} strokeOpacity={0.4} fill="none" />
          <Rect x={2} y={2} width={17} height={9} rx={2} fill={C.text} />
          <Path d="M25 4.5v4a2 2 0 0 0 0-4Z" fill={C.text} fillOpacity={0.4} />
        </Svg>
      </View>
    </View>
  );
}

// Grano en mosaico de 160 px. resizeMode="repeat" no repite en web, por eso se arma a mano
export function Grain() {
  const { width, height } = useWindowDimensions();
  const cols = Math.ceil(width / 160);
  const rows = Math.ceil(height / 160);
  return (
    <View style={[StyleSheet.absoluteFill, { flexDirection: "row", flexWrap: "wrap", width: cols * 160, opacity: 0.45 }]} pointerEvents="none">
      {Array.from({ length: cols * rows }, (_, i) => (
        <Image key={i} source={GRAIN} style={{ width: 160, height: 160 }} />
      ))}
    </View>
  );
}

// ── Pantalla: fondo con grano, área segura y footer fijo para el pulgar ──
export function Screen({ children, footer, scroll = true, pad = true, bg = C.bg }: { children: ReactNode; footer?: ReactNode; scroll?: boolean; pad?: boolean; bg?: string }) {
  const insets = useSafeAreaInsets();
  const top = Platform.OS === "web" ? 0 : insets.top;
  const bottom = Platform.OS === "web" ? 26 : Math.max(insets.bottom, 16);
  const body = pad ? { paddingHorizontal: PAD } : null;
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <Grain />
      <View style={{ height: top }} />
      <FakeStatusBar />
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[body, { paddingBottom: 24 }]} showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, body]}>{children}</View>
      )}
      {footer ? <View style={{ paddingHorizontal: PAD, paddingTop: 12, paddingBottom: bottom, gap: 10 }}>{footer}</View> : <View style={{ height: bottom - 10 }} />}
    </View>
  );
}

// ── Barra superior ──
export function TopBar({ title, sub, back = true, right }: { title?: string; sub?: string; back?: boolean; right?: ReactNode }) {
  return (
    <View style={s.topbar}>
      {back ? (
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} hitSlop={12} style={s.iconBtn}>
          <Icon name="chevronLeft" size={22} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        {title ? <T v="h2">{title}</T> : null}
        {sub ? <T v="small" style={{ marginTop: 1 }}>{sub}</T> : null}
      </View>
      {right}
    </View>
  );
}

export function IconButton({ name, onPress, color = C.text }: { name: IconName; onPress?: () => void; color?: string }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} style={({ pressed }) => [s.iconBtn, pressed && { opacity: 0.6 }]}>
      <Icon name={name} size={20} color={color} />
    </Pressable>
  );
}

// ── Botones ──
type BtnKind = "primary" | "secondary" | "ghost" | "danger" | "dangerSolid";
export function Button({ label, onPress, kind = "primary", icon, right, disabled, style }: { label: string; onPress?: () => void; kind?: BtnKind; icon?: IconName; right?: string; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const bg = { primary: C.accent, secondary: C.raised, ghost: "transparent", danger: C.incidentSoft, dangerSolid: C.incident }[kind];
  const fg = { primary: C.accentInk, secondary: C.text, ghost: C.text2, danger: C.incident, dangerSolid: "#ffffff" }[kind];
  const border = { primary: C.accent, secondary: C.line2, ghost: C.line2, danger: "rgba(224,104,90,0.35)", dangerSolid: C.incident }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 }, style]}
    >
      {icon ? <Icon name={icon} size={20} color={fg} strokeWidth={1.9} /> : null}
      <Text style={[s.btnText, { color: fg }]}>{label}</Text>
      {right ? <Text style={[s.btnRight, { color: fg }]}>{right}</Text> : null}
    </Pressable>
  );
}

// ── Piezas ──
export function Dot({ color, size = 8, ring }: { color: string; size?: number; ring?: boolean }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: color,
        ...(ring ? { shadowColor: color, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } } : null),
      }}
    />
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { backgroundColor: C.surface2 }, style]}>
        {children}
      </Pressable>
    );
  return <View style={[s.card, style]}>{children}</View>;
}

export function Hairline({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: C.line2 }, style]} />;
}

export function Kpi({ label, value, unit, tone = C.text, mini }: { label: string; value: string | number; unit?: string; tone?: string; mini?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <T v="label">{label}</T>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 5 }}>
        <Text style={[V.monoBig, mini && { fontSize: 22, lineHeight: 26 }, { color: tone }]}>{value}</Text>
        {unit ? <T v="small">{unit}</T> : null}
      </View>
    </View>
  );
}

export function Tag({ label, color = C.muted }: { label: string; color?: string }) {
  return (
    <View style={s.tag}>
      <Dot color={color} size={6} />
      <Text style={[s.tagText, { color: C.text2 }]}>{label}</Text>
    </View>
  );
}

export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 26, marginBottom: 10 }}>
      <T v="label">{children}</T>
      {right}
    </View>
  );
}

export function Progress({ value, color = C.accent, track = C.raised, height = 4 }: { value: number; color?: string; track?: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: "hidden" }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height, backgroundColor: color, borderRadius: height }} />
    </View>
  );
}

export const s = StyleSheet.create({
  status: { height: 50, paddingHorizontal: 30, paddingTop: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  statusTime: { fontFamily: F.semibold, fontSize: 16, color: C.text, letterSpacing: -0.2 },
  topbar: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingVertical: 6 },
  iconBtn: { width: 40, height: 40, borderRadius: R.md, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, alignItems: "center", justifyContent: "center", backgroundColor: C.surface },
  btn: { minHeight: 58, borderRadius: R.lg, borderWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 20 },
  btnText: { fontFamily: F.semibold, fontSize: 16, letterSpacing: -0.1 },
  btnRight: { fontFamily: F.monoMedium, fontSize: 14, opacity: 0.7, marginLeft: 2 },
  card: { backgroundColor: C.surface, borderRadius: R.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, padding: 16 },
  tag: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 9, paddingVertical: 5, borderRadius: R.pill, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line2, backgroundColor: C.surface },
  tagText: { fontFamily: F.medium, fontSize: 12 },
});
