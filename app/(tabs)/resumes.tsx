import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Card, PageIntro, palette, PrimaryButton, ProgressBar, SectionLabel } from "@/components/cv/ui";
import { deleteResumeFiles } from "@/lib/cv-files";
import { useResume } from "@/lib/cv-context";

const body = "Tajawal_400Regular";
const medium = "Tajawal_500Medium";
const bold = "Tajawal_700Bold";

export default function ResumesScreen() {
  const router = useRouter();
  const { resume, hasContent, progress, resetResume } = useResume();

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
  const deleteResume = () => {
    Alert.alert("حذف السيرة نهائيًا؟", "ستُحذف سيرتك من هذا الجهاز — بياناتك وصورتك الشخصية ومرفقاتك كلها — ولا يمكن التراجع بعد الحذف.", [
      { text: "إلغاء", style: "cancel" },
      {
        text: "حذف السيرة",
        style: "destructive",
        onPress: () => {
          deleteResumeFiles(resume);
          resetResume();
        },
      },
    ]);
  };
  const sectionsFilled = [
    Boolean(resume.fullName.trim() && resume.jobTitle.trim()),
    resume.experiences.some((item) => item.title.trim()),
    resume.education.some((item) => item.degree.trim()),
    resume.skills.length > 0,
  ].filter(Boolean).length;

  return (
    <ScreenContainer containerClassName="bg-[#FBF8F4]" safeAreaClassName="bg-[#FBF8F4]">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 22, paddingBottom: 36, gap: 22 }}>
        <PageIntro eyebrow="مساحتك المهنية" title="سيرتي" description="مسودتك محفوظة على هذا الجهاز، وتقدر ترجع لها متى ما احتجت." />

        {hasContent ? (
          <Card style={{ gap: 17 }}>
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 20, textAlign: "right" }}>
                  {resume.fullName.trim() || "سيرتي المهنية"}
                </Text>
                <Text style={{ color: palette.muted, fontFamily: body, fontSize: 14, textAlign: "right" }}>
                  {resume.jobTitle.trim() || "أكمل بياناتك الشخصية"}
                </Text>
              </View>
              <View style={{ backgroundColor: palette.peachLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 }}>
                <Text style={{ color: palette.clay, fontFamily: medium, fontSize: 12 }}>مسودة</Text>
              </View>
            </View>
            <ProgressBar value={progress} />
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}>
              <Text style={{ color: palette.muted, fontFamily: body, fontSize: 12 }}>{sectionsFilled} من 4 أقسام أساسية</Text>
              <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 12 }}>{progress}% مكتمل</Text>
            </View>
            <PrimaryButton label="متابعة التحرير" icon="create-outline" onPress={() => router.push("/editor")} />
            <PrimaryButton label="معاينة السيرة" icon="eye-outline" tone="outline" onPress={() => router.push("/preview")} />
            <PrimaryButton label="كتابة سيرة جديدة" icon="add-circle-outline" tone="outline" onPress={startNewResume} />
            <Pressable onPress={deleteResume} style={{ borderWidth: 1, borderColor: "#C0453E", borderRadius: 16, paddingVertical: 13, alignItems: "center", justifyContent: "center", flexDirection: "row-reverse", gap: 8 }}>
              <Ionicons name="trash-outline" size={17} color="#C0453E" />
              <Text style={{ color: "#C0453E", fontFamily: bold, fontSize: 14 }}>حذف السيرة نهائيًا</Text>
            </Pressable>
          </Card>
        ) : (
          <Card style={{ alignItems: "center", gap: 12, paddingVertical: 30 }}>
            <Text style={{ color: palette.clay, fontSize: 34 }}>✦</Text>
            <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 19 }}>لسه ما كتبت سيرتك</Text>
            <Text style={{ color: palette.muted, fontFamily: body, fontSize: 14, lineHeight: 22, textAlign: "center" }}>
              ابدأ ببياناتك الأساسية، وبعدها أضف الخبرات والتعليم والمهارات.
            </Text>
            <PrimaryButton label="ابدأ كتابة السيرة" icon="arrow-forward" onPress={() => router.push("/editor")} />
          </Card>
        )}

        <View style={{ gap: 12 }}>
          <SectionLabel>أقسام تقدر تعدّلها</SectionLabel>
          {["البيانات الشخصية ووسائل التواصل", "الخبرات المهنية والإنجازات", "التعليم والمؤهلات", "المهارات"].map((section, index) => (
            <View key={section} style={{ flexDirection: "row-reverse", gap: 12, alignItems: "center", paddingVertical: 9 }}>
              <View style={{ width: 30, height: 30, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: palette.peachLight }}>
                <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 12 }}>0{index + 1}</Text>
              </View>
              <Text style={{ flex: 1, color: palette.ink, fontFamily: medium, fontSize: 14, textAlign: "right" }}>{section}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}
