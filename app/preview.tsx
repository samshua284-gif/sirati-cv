import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Platform, Pressable, ScrollView, Text, View } from "react-native";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

import { ScreenContainer } from "@/components/screen-container";
import { Card, PageIntro, palette, PrimaryButton, SectionLabel } from "@/components/cv/ui";
import { ACCENTS, FONT_SCALES, resolveAccent, sanitizeFontScale } from "@/lib/cv-appearance";
import { readFileBase64 } from "@/lib/cv-files";
import { useResume } from "@/lib/cv-context";
import { buildResumeHtml, type ResumeHtmlAssets } from "@/lib/pdf-template";

const body = "Tajawal_400Regular";
const medium = "Tajawal_500Medium";
const bold = "Tajawal_700Bold";

/** One attachment page at its real aspect ratio, so trimmed pages show no fake white frame. */
function DocImage({ uri }: { uri: string }) {
  const [aspect, setAspect] = useState(0.707);
  useEffect(() => {
    let active = true;
    Image.getSize(
      uri,
      (width, height) => {
        if (active && width > 0 && height > 0) setAspect(width / height);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [uri]);
  return <Image source={{ uri }} style={{ width: "100%", aspectRatio: aspect, borderRadius: 8, backgroundColor: "#F5F1EC" }} resizeMode="cover" />;
}

export default function PreviewScreen() {
  const router = useRouter();
  const { resume, updateResume } = useResume();
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState("");
  const preset = resolveAccent(resume);
  const accent = preset.accent;
  const accentSoft = preset.soft;
  const fontScale = sanitizeFontScale(resume.fontScale);
  /** Scale a document-preview size by the chosen font step (the app chrome never scales). */
  const S = (size: number) => Math.round(size * fontScale);
  const experiences = resume.experiences.filter((item) => item.title.trim() || item.company.trim() || item.details.trim());
  const education = resume.education.filter((item) => item.degree.trim() || item.institution.trim() || item.details.trim());

  const exportPdf = async () => {
    setExporting(true);
    setMessage("");
    try {
      // Inline the photo and attachment pages as data URLs so the printed PDF
      // carries them reliably, without depending on local-file access in print.
      let assets: ResumeHtmlAssets | undefined;
      try {
        const photo = resume.photoUri ? `data:image/jpeg;base64,${await readFileBase64(resume.photoUri)}` : undefined;
        const documents: string[] = [];
        for (const uri of resume.documentImages) {
          documents.push(`data:image/jpeg;base64,${await readFileBase64(uri)}`);
        }
        assets = { photo, documents };
      } catch {
        assets = undefined;
      }
      const html = buildResumeHtml(resume, assets);
      if (Platform.OS === "web") {
        await Print.printAsync({ html });
        setMessage("من نافذة الطباعة اختر «حفظ كـ PDF» لتنزيل نسختك.");
        return;
      }
      const file = await Print.printToFileAsync({ html, base64: false });
      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(file.uri, { mimeType: "application/pdf", dialogTitle: "مشاركة سيرتك الذاتية" });
        setMessage("تم تجهيز ملف PDF. اختر وجهة الحفظ أو المشاركة.");
      } else {
        setMessage(`تم إنشاء ملف PDF: ${file.uri}`);
      }
    } catch {
      setMessage("ما قدرنا نجهّز الملف الآن. حاول مرة ثانية بعد قليل.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScreenContainer containerClassName="bg-[#FBF8F4]" safeAreaClassName="bg-[#FBF8F4]">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 34, gap: 18 }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 15, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border }}>
            <Ionicons name="arrow-forward" size={19} color={palette.ink} />
          </Pressable>
          <Text style={{ color: palette.green, fontFamily: medium, fontSize: 12 }}>معاينة قبل التصدير</Text>
          <View style={{ width: 42 }} />
        </View>

        <PageIntro eyebrow="اللمسة الأخيرة" title="سيرتك بشكلها الجديد" description="بدّل القالب واللون وحجم الخط وشوف كيف بتظهر معلوماتك في ملف PDF." />

        <View style={{ gap: 10 }}>
          <SectionLabel>اختَر القالب</SectionLabel>
          <View style={{ flexDirection: "row-reverse", gap: 10 }}>
            {([
              { id: "warm" as const, title: "بساطة دافئة", subtitle: "طيني وخوخي", color: palette.clay, background: palette.peachLight },
              { id: "classic" as const, title: "رصانة عملية", subtitle: "حبر وأبيض", color: palette.navy, background: "#E8EEF2" },
            ]).map((template) => {
              const selected = resume.template === template.id;
              return (
                <Pressable key={template.id} onPress={() => updateResume({ template: template.id, accentKey: template.id === "classic" ? "navy" : "maroon" })} style={{ flex: 1, borderRadius: 18, padding: 13, gap: 9, borderWidth: selected ? 2 : 1, borderColor: selected ? template.color : palette.border, backgroundColor: palette.surface }}>
                  <View style={{ height: 38, borderRadius: 10, backgroundColor: template.background, justifyContent: "center", paddingHorizontal: 9 }}>
                    <View style={{ height: 4, width: "58%", backgroundColor: template.color, borderRadius: 2, alignSelf: "flex-start" }} />
                    <View style={{ height: 3, width: "78%", backgroundColor: "#CFC4BD", borderRadius: 2, marginTop: 6, alignSelf: "flex-start" }} />
                  </View>
                  <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 14, textAlign: "right" }}>{template.title}</Text>
                  <Text style={{ color: palette.muted, fontFamily: body, fontSize: 11, textAlign: "right" }}>{template.subtitle}</Text>
                  {selected ? <Text style={{ color: template.color, fontFamily: medium, fontSize: 11, textAlign: "right" }}>محدد ✓</Text> : null}
                </Pressable>
              );
            })}
          </View>
        </View>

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
                <Pressable key={step.key} onPress={() => updateResume({ fontScale: step.value })} style={{ flex: 1, borderRadius: 14, paddingVertical: 10, alignItems: "center", borderWidth: selected ? 2 : 1, borderColor: selected ? accent : palette.border, backgroundColor: selected ? accentSoft : palette.surface }}>
                  <Text style={{ color: palette.ink, fontFamily: selected ? bold : medium, fontSize: 13 }}>{step.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ backgroundColor: "#EAE4DE", padding: 12, borderRadius: 23 }}>
          <View style={{ minHeight: 450, backgroundColor: palette.white, borderRadius: 12, padding: 20, gap: 14, borderTopWidth: 4, borderTopColor: accent }}>
            <View style={{ paddingBottom: 13, borderBottomWidth: 1, borderBottomColor: palette.border }}>
              <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 12 }}>
                {resume.photoUri ? (
                  <Image source={{ uri: resume.photoUri }} style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: accentSoft }} />
                ) : null}
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={{ color: accent, fontFamily: bold, fontSize: S(25), textAlign: "right" }}>{resume.fullName.trim() || "اسمك هنا"}</Text>
                  <Text style={{ color: palette.ink, fontFamily: medium, fontSize: S(16), textAlign: "right" }}>{resume.jobTitle.trim() || "المسمّى الوظيفي"}</Text>
                  <Text style={{ color: palette.muted, fontFamily: body, fontSize: S(11), textAlign: "right" }}>
                    {[resume.city, resume.phone, resume.email].filter((value) => value.trim()).join("  •  ") || "المدينة  •  الجوال  •  البريد الإلكتروني"}
                  </Text>
                </View>
              </View>
            </View>

            {resume.summary.trim() ? (
              <View style={{ backgroundColor: accentSoft, padding: 12, borderRadius: 12 }}>
                <Text style={{ color: palette.ink, fontFamily: body, fontSize: S(12), lineHeight: S(20), textAlign: "right" }}>{resume.summary.trim()}</Text>
              </View>
            ) : null}

            {experiences.length ? (
              <View style={{ gap: 9 }}>
                <Text style={{ color: accent, fontFamily: bold, fontSize: S(15), textAlign: "right" }}>الخبرات المهنية</Text>
                {experiences.map((item) => (
                  <View key={item.id} style={{ gap: 3, paddingRight: 10, borderRightWidth: 2, borderRightColor: accentSoft }}>
                    <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", gap: 10 }}>
                      <Text style={{ color: palette.ink, fontFamily: bold, fontSize: S(12), flex: 1, textAlign: "right" }}>{item.title}</Text>
                      <Text style={{ color: palette.muted, fontFamily: body, fontSize: S(10) }}>{item.period}</Text>
                    </View>
                    <Text style={{ color: palette.muted, fontFamily: body, fontSize: S(11), textAlign: "right" }}>{item.company}</Text>
                    {item.details.trim() ? <Text style={{ color: palette.ink, fontFamily: body, fontSize: S(11), lineHeight: S(17), textAlign: "right" }}>{item.details}</Text> : null}
                  </View>
                ))}
              </View>
            ) : null}

            {education.length ? (
              <View style={{ gap: 8 }}>
                <Text style={{ color: accent, fontFamily: bold, fontSize: S(15), textAlign: "right" }}>التعليم</Text>
                {education.map((item) => (
                  <View key={item.id} style={{ gap: 3 }}>
                    <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", gap: 10 }}>
                      <Text style={{ color: palette.ink, fontFamily: bold, fontSize: S(12), flex: 1, textAlign: "right" }}>{item.degree}</Text>
                      <Text style={{ color: palette.muted, fontFamily: body, fontSize: S(10) }}>{item.period}</Text>
                    </View>
                    <Text style={{ color: palette.muted, fontFamily: body, fontSize: S(11), textAlign: "right" }}>{item.institution}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {resume.skills.length ? (
              <View style={{ gap: 8 }}>
                <Text style={{ color: accent, fontFamily: bold, fontSize: S(15), textAlign: "right" }}>المهارات</Text>
                <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 6 }}>
                  {resume.skills.map((skill, index) => <Text key={`${skill}-${index}`} style={{ overflow: "hidden", color: accent, backgroundColor: accentSoft, borderRadius: 12, paddingHorizontal: 9, paddingVertical: 4, fontFamily: medium, fontSize: S(10) }}>{skill}</Text>)}
                </View>
              </View>
            ) : null}

            {resume.documentImages.length ? (
              <View style={{ gap: 10 }}>
                <Text style={{ color: accent, fontFamily: bold, fontSize: S(15), textAlign: "right" }}>المرفقات</Text>
                <View style={{ gap: 24 }}>
                  {resume.documentImages.map((uri) => (
                    <DocImage key={uri} uri={uri} />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        </View>

        <Card style={{ backgroundColor: "#F3F5EE", borderColor: "#E3E9DB", gap: 4 }}>
          <Text style={{ color: palette.green, fontFamily: bold, fontSize: 14, textAlign: "right" }}>ملاحظة قبل التصدير</Text>
          <Text style={{ color: palette.ink, fontFamily: body, fontSize: 13, lineHeight: 20, textAlign: "right" }}>
            خذ نظرة أخيرة على بيانات التواصل والتواريخ. ملف PDF يُنشأ على جهازك.
          </Text>
        </Card>

        {message ? <Text accessibilityRole="alert" style={{ color: palette.green, fontFamily: medium, fontSize: 13, lineHeight: 21, textAlign: "right" }}>{message}</Text> : null}
        <PrimaryButton label={exporting ? "جارٍ تجهيز PDF…" : "تصدير ومشاركة PDF"} icon="download-outline" onPress={() => void exportPdf()} />
        <PrimaryButton label="العودة للتعديل" icon="create-outline" tone="outline" onPress={() => router.push("/editor")} />
      </ScrollView>
    </ScreenContainer>
  );
}
