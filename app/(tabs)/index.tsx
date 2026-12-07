import { useRouter } from "expo-router";
import { Alert, ScrollView, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { BrandMark, Card, palette, PrimaryButton, ProgressBar, SectionLabel } from "@/components/cv/ui";
import { deleteResumeFiles } from "@/lib/cv-files";
import { useResume } from "@/lib/cv-context";

const body = "Tajawal_400Regular";
const medium = "Tajawal_500Medium";
const bold = "Tajawal_700Bold";

export default function HomeScreen() {
  const router = useRouter();
  const { resume, ready, progress, hasContent, resetResume } = useResume();

  const startNewResume = () => {
    Alert.alert("بدء سيرة جديدة؟", "ستُحذف مسودتك الحالية من هذا الجهاز — بما فيها الصورة الشخصية والمرفقات — وتبدأ سيرة فارغة.", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "بدء سيرة جديدة",
        style: "destructive",
        onPress: () => {
          deleteResumeFiles(resume);
          resetResume();
          router.push("/editor");
        },
      },
    ]);
  };

  return (
    <ScreenContainer containerClassName="bg-[#FBF8F4]" safeAreaClassName="bg-[#FBF8F4]">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 22, paddingBottom: 34, gap: 20 }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 11 }}>
            <BrandMark />
            <View>
              <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 19 }}>سيرتي</Text>
              <Text style={{ color: palette.muted, fontFamily: body, fontSize: 12 }}>مساحة خبرتك المهنية</Text>
            </View>
          </View>
          <View style={{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border }}>
            <Text style={{ color: palette.green, fontFamily: medium, fontSize: 12 }}>خصوصيتك أولًا</Text>
          </View>
        </View>

        <View style={{ backgroundColor: palette.peachLight, borderRadius: 28, padding: 22, gap: 13, overflow: "hidden" }}>
          <View style={{ alignSelf: "flex-start", paddingHorizontal: 11, paddingVertical: 6, backgroundColor: "rgba(255,255,255,0.72)", borderRadius: 20 }}>
            <Text style={{ color: palette.clay, fontFamily: medium, fontSize: 12 }}>خطوة واضحة لمستقبل أقرب</Text>
          </View>
          <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 30, lineHeight: 39, textAlign: "right" }}>
            خلّ خبرتك{`\n`}تتكلّم.
          </Text>
          <Text style={{ color: palette.muted, fontFamily: body, fontSize: 15, lineHeight: 24, textAlign: "right" }}>
            رتّب محطاتك المهنية في سيرة تشبهك، خطوة بخطوة.
          </Text>
          <View style={{ marginTop: 2, alignSelf: "flex-start" }}>
            <PrimaryButton
              label={hasContent ? "تابع كتابة سيرتك" : "ابدأ سيرتك الآن"}
              icon="arrow-forward"
              onPress={() => router.push("/editor")}
            />
          </View>
          {hasContent ? (
            <View style={{ alignSelf: "flex-start" }}>
              <PrimaryButton label="سيرة جديدة" icon="add-circle-outline" tone="outline" onPress={startNewResume} />
            </View>
          ) : null}
          <View style={{ position: "absolute", left: -20, bottom: -34, opacity: 0.1 }}>
            <BrandMark size={140} />
          </View>
        </View>

        <View style={{ gap: 12 }}>
          <SectionLabel trailing={<Text style={{ color: palette.muted, fontFamily: body, fontSize: 13 }}>مسودتك الحالية</Text>}>
            تقدمك
          </SectionLabel>
          <Card style={{ gap: 14 }}>
            <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
              <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 12, flex: 1 }}>
                <View style={{ width: 44, height: 44, borderRadius: 15, backgroundColor: palette.peachLight, alignItems: "center", justifyContent: "center" }}>
                  <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 18 }}>CV</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text numberOfLines={1} style={{ color: palette.ink, fontFamily: bold, fontSize: 17, textAlign: "right" }}>
                    {resume.fullName.trim() || "سيرتي المهنية"}
                  </Text>
                  <Text numberOfLines={1} style={{ color: palette.muted, fontFamily: body, fontSize: 13, textAlign: "right" }}>
                    {resume.jobTitle.trim() || (ready ? "أضف مسماك الوظيفي" : "جارٍ تحميل المسودة…")}
                  </Text>
                </View>
              </View>
              <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 15 }}>{progress}%</Text>
            </View>
            <ProgressBar value={progress} />
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: palette.muted, fontFamily: body, fontSize: 12 }}>
                {progress === 100 ? "جاهزة للمعاينة" : "أكمل الأقسام الأساسية"}
              </Text>
              <Text style={{ color: palette.clay, fontFamily: medium, fontSize: 12 }}>حفظ تلقائي على جهازك</Text>
            </View>
          </Card>
        </View>

        <View style={{ gap: 12 }}>
          <SectionLabel>أقسام سيرتك</SectionLabel>
          <View style={{ flexDirection: "row-reverse", gap: 10 }}>
            {["بياناتك", "خبراتك", "تعليمك", "مهاراتك"].map((item, index) => (
              <View key={item} style={{ flex: 1, minHeight: 77, padding: 10, borderRadius: 17, backgroundColor: palette.white, borderColor: palette.border, borderWidth: 1, justifyContent: "space-between" }}>
                <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 12 }}>0{index + 1}</Text>
                <Text style={{ color: palette.ink, fontFamily: medium, fontSize: 13, textAlign: "right" }}>{item}</Text>
              </View>
            ))}
          </View>
        </View>

        <Card style={{ flexDirection: "row-reverse", alignItems: "center", gap: 12, backgroundColor: "#F3F5EE", borderColor: "#E3E9DB" }}>
          <Text style={{ fontSize: 20 }}>✦</Text>
          <Text style={{ flex: 1, color: palette.ink, fontFamily: body, fontSize: 13, lineHeight: 21, textAlign: "right" }}>
            بيانات سيرتك محفوظة على جهازك، ولا نرسلها إلى أي خادم.
          </Text>
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}
