import { Pressable, Text, View } from "react-native";

import { palette, SectionLabel } from "@/components/cv/ui";
import { ACCENTS, FONT_SCALES, resolveAccent, sanitizeFontScale } from "@/lib/cv-appearance";
import { useResume } from "@/lib/cv-context";

const body = "Tajawal_400Regular";
const medium = "Tajawal_500Medium";
const bold = "Tajawal_700Bold";

/**
 * The CV document's appearance controls — accent colour swatches and the
 * three font-size steps. Shared by the preview screen and the «سيرتي»
 * tab so the choice can be changed from either place; it is stored on
 * the resume and applies to the preview and the exported PDF alike.
 */
export function AppearanceControls() {
  const { resume, updateResume } = useResume();
  const preset = resolveAccent(resume);
  const fontScale = sanitizeFontScale(resume.fontScale);

  return (
    <>
      <View style={{ gap: 10 }}>
        <SectionLabel>لون السيرة</SectionLabel>
        <View style={{ flexDirection: "row-reverse", gap: 8, flexWrap: "wrap" }}>
          {ACCENTS.map((swatch) => {
            const selected = preset.key === swatch.key;
            return (
              <Pressable key={swatch.key} onPress={() => updateResume({ accentKey: swatch.key })} style={{ alignItems: "center", gap: 5, width: 52 }}>
                <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: swatch.accent, borderWidth: selected ? 3 : 1, borderColor: selected ? palette.ink : palette.border }} />
                <Text style={{ color: selected ? palette.ink : palette.muted, fontFamily: selected ? bold : body, fontSize: 10 }}>{swatch.label}{selected ? " ✓" : ""}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <SectionLabel>حجم خط السيرة</SectionLabel>
        <View style={{ flexDirection: "row-reverse", gap: 10 }}>
          {FONT_SCALES.map((step) => {
            const selected = fontScale === step.value;
            return (
              <Pressable key={step.key} onPress={() => updateResume({ fontScale: step.value })} style={{ flex: 1, borderRadius: 14, paddingVertical: 10, alignItems: "center", borderWidth: selected ? 2 : 1, borderColor: selected ? preset.accent : palette.border, backgroundColor: selected ? preset.soft : palette.surface }}>
                <Text style={{ color: palette.ink, fontFamily: selected ? bold : medium, fontSize: 13 }}>{step.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
}
