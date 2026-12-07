import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import {
  Image,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from "react-native";

export const palette = {
  background: "#FBF8F4",
  surface: "#FFFDFB",
  ink: "#332824",
  muted: "#83736B",
  border: "#EDE3DC",
  clay: "#9A4F4A",
  clayDark: "#7C3F3B",
  peach: "#F3D5C7",
  peachLight: "#F9E9E1",
  green: "#4D725F",
  white: "#FFFFFF",
  navy: "#17324D",
};

const font = "Tajawal_400Regular";
const medium = "Tajawal_500Medium";
const bold = "Tajawal_700Bold";

export function BrandMark({ size = 42 }: { size?: number }) {
  return (
    <View
      accessibilityLabel="شعار سيرتي"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.34,
        backgroundColor: palette.peach,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {Platform.OS === "web" ? (
        <Image
          source={{ uri: "/manus-storage/public/async-images/GujJ1ktFcE2a9b0QYdKPiY/image-1.webp" }}
          resizeMode="contain"
          style={{ width: size, height: size, borderRadius: size * 0.34 }}
          accessibilityLabel="أيقونة سيرتي"
        />
      ) : (
        <Ionicons name="document-text" size={size * 0.53} color={palette.clay} />
      )}
    </View>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <View style={{ gap: 5, alignItems: "flex-start" }}>
      {eyebrow ? <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 13 }}>{eyebrow}</Text> : null}
      <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 27, lineHeight: 35, textAlign: "right", writingDirection: "rtl" }}>
        {title}
      </Text>
      {description ? (
        <Text style={{ color: palette.muted, fontFamily: font, fontSize: 15, lineHeight: 23, textAlign: "right", writingDirection: "rtl" }}>
          {description}
        </Text>
      ) : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  tone = "clay",
  compact = false,
}: {
  label: string;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: "clay" | "dark" | "outline";
  compact?: boolean;
}) {
  const backgroundColor = tone === "clay" ? palette.clay : tone === "dark" ? palette.ink : "transparent";
  const color = tone === "outline" ? palette.clay : palette.white;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: compact ? 42 : 52,
        borderRadius: 17,
        paddingHorizontal: compact ? 15 : 19,
        backgroundColor,
        borderWidth: tone === "outline" ? 1 : 0,
        borderColor: palette.clay,
        opacity: pressed ? 0.86 : 1,
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "row-reverse",
        gap: 9,
      })}
    >
      {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
      <Text style={{ color, fontFamily: bold, fontSize: compact ? 14 : 16 }}>{label}</Text>
    </Pressable>
  );
}

export function QuietButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ paddingVertical: 10, paddingHorizontal: 8 }}>
      <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return (
    <View
      style={[
        {
          backgroundColor: palette.surface,
          borderColor: palette.border,
          borderWidth: 1,
          borderRadius: 22,
          padding: 18,
          shadowColor: "#3A251B",
          shadowOpacity: 0.035,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 4 },
          elevation: 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  keyboardType,
  inputProps,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  keyboardType?: KeyboardTypeOptions;
  inputProps?: TextInputProps;
}) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={{ color: palette.ink, fontFamily: medium, fontSize: 14, textAlign: "right" }}>{label}</Text>
      <TextInput
        {...inputProps}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#AA9B92"
        multiline={multiline}
        keyboardType={keyboardType}
        textAlign="right"
        style={{
          minHeight: multiline ? 104 : 50,
          borderWidth: 1,
          borderColor: palette.border,
          backgroundColor: palette.white,
          borderRadius: 15,
          paddingHorizontal: 14,
          paddingVertical: multiline ? 12 : 0,
          color: palette.ink,
          fontFamily: font,
          fontSize: 15,
          textAlignVertical: multiline ? "top" : "center",
          writingDirection: "rtl",
        }}
      />
    </View>
  );
}

export function SectionLabel({ children, trailing }: { children: string; trailing?: ReactNode }) {
  return (
    <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 18 }}>{children}</Text>
      {trailing}
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const safeValue = Math.max(0, Math.min(100, value));
  return (
    <View style={{ height: 8, overflow: "hidden", borderRadius: 8, backgroundColor: palette.peachLight }}>
      <View style={{ height: 8, width: `${safeValue}%`, borderRadius: 8, backgroundColor: palette.clay }} />
    </View>
  );
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: palette.border }} />;
}
