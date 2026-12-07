import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { Card, Field, palette, PrimaryButton, ProgressBar, SectionLabel } from "@/components/cv/ui";
import { useResume } from "@/lib/cv-context";

const body = "Tajawal_400Regular";
const medium = "Tajawal_500Medium";
const bold = "Tajawal_700Bold";

const steps = [
  { title: "بياناتك", hint: "خلّنا نتعرّف عليك" },
  { title: "خبراتك", hint: "أبرز محطاتك المهنية" },
  { title: "تعليمك", hint: "دراستك ومؤهلاتك" },
  { title: "مهاراتك", hint: "الأشياء اللي تتقنها" },
];

export default function EditorScreen() {
  const router = useRouter();
  const {
    resume,
    ready,
    updateResume,
    updateExperience,
    updateEducation,
    addExperience,
    removeExperience,
    addEducation,
    removeEducation,
  } = useResume();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");

  const [skillsDraft, setSkillsDraft] = useState<string | null>(null);
  const skillsText = skillsDraft ?? resume.skills.join("، ");

  const commitSkills = () => {
    updateResume({ skills: skillsText.split(/[,،]/).map((item) => item.trim()).filter(Boolean) });
    setSkillsDraft(null);
  };

  const goNext = () => {
    if (step === 0 && (!resume.fullName.trim() || !resume.jobTitle.trim())) {
      setError("اكتب اسمك ومسمّاك الوظيفي عشان نبدأ.");
      return;
    }
    setError("");
    if (step === 3) commitSkills();
    if (step < steps.length - 1) setStep((current) => current + 1);
    else router.push("/preview");
  };

  const goBack = () => {
    if (step === 3) commitSkills();
    if (step > 0) setStep((current) => current - 1);
    else router.back();
  };

  if (!ready) {
    return (
      <ScreenContainer containerClassName="bg-[#FBF8F4]" safeAreaClassName="bg-[#FBF8F4]">
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
          <ActivityIndicator color={palette.clay} />
          <Text style={{ color: palette.muted, fontFamily: medium, fontSize: 14 }}>نجهّز مسودتك المحفوظة…</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer containerClassName="bg-[#FBF8F4]" safeAreaClassName="bg-[#FBF8F4]">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={{ flex: 1 }}>
          <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12, gap: 13 }}>
            <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
              <Pressable accessibilityRole="button" onPress={goBack} style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 15, backgroundColor: palette.white, borderWidth: 1, borderColor: palette.border }}>
                <Ionicons name="arrow-forward" size={19} color={palette.ink} />
              </Pressable>
              <View style={{ alignItems: "center" }}>
                <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 16 }}>إنشاء سيرتك</Text>
                <Text style={{ color: palette.green, fontFamily: medium, fontSize: 11 }}>يحفظ تلقائيًا على جهازك</Text>
              </View>
              <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 13 }}>{step + 1} / {steps.length}</Text>
            </View>
            <ProgressBar value={((step + 1) / steps.length) * 100} />
            <View style={{ flexDirection: "row-reverse", justifyContent: "space-between" }}>
              {steps.map((item, index) => (
                <View key={item.title} style={{ flexDirection: "row-reverse", alignItems: "center", gap: 5 }}>
                  <View style={{ width: 21, height: 21, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: index <= step ? palette.clay : palette.peachLight }}>
                    <Text style={{ color: index <= step ? palette.white : palette.muted, fontFamily: bold, fontSize: 10 }}>{index + 1}</Text>
                  </View>
                  <Text style={{ color: index === step ? palette.clay : palette.muted, fontFamily: index === step ? bold : body, fontSize: 11 }}>{item.title}</Text>
                </View>
              ))}
            </View>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20, gap: 16 }}>
            <View style={{ gap: 4, alignItems: "flex-start", marginTop: 4 }}>
              <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 13 }}>الخطوة 0{step + 1}</Text>
              <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 25 }}>{steps[step]?.title}</Text>
              <Text style={{ color: palette.muted, fontFamily: body, fontSize: 14 }}>{steps[step]?.hint}</Text>
            </View>

            {step === 0 ? (
              <Card style={{ gap: 14 }}>
                <Field label="الاسم الكامل *" placeholder="مثال: نورة أحمد" value={resume.fullName} onChangeText={(fullName) => updateResume({ fullName })} inputProps={{ autoComplete: "name", autoCapitalize: "words", returnKeyType: "next" }} />
                <Field label="المسمّى الوظيفي *" placeholder="مثال: أخصائية تسويق رقمي" value={resume.jobTitle} onChangeText={(jobTitle) => updateResume({ jobTitle })} inputProps={{ autoCapitalize: "sentences", returnKeyType: "next" }} />
                <Field label="البريد الإلكتروني" placeholder="name@example.com" value={resume.email} onChangeText={(email) => updateResume({ email })} keyboardType="email-address" inputProps={{ autoCapitalize: "none", autoComplete: "email" }} />
                <Field label="رقم الجوال" placeholder="05X XXX XXXX" value={resume.phone} onChangeText={(phone) => updateResume({ phone })} keyboardType="phone-pad" inputProps={{ autoComplete: "tel" }} />
                <Field label="المدينة" placeholder="مثال: الرياض" value={resume.city} onChangeText={(city) => updateResume({ city })} />
                <Field label="نبذة مهنية" placeholder="اكتب نبذة قصيرة عن خبرتك وما يميزك…" value={resume.summary} onChangeText={(summary) => updateResume({ summary })} multiline inputProps={{ maxLength: 500 }} />
              </Card>
            ) : null}

            {step === 1 ? (
              <View style={{ gap: 12 }}>
                <SectionLabel trailing={<Text style={{ color: palette.muted, fontFamily: body, fontSize: 12 }}>اختياري</Text>}>الخبرات المهنية</SectionLabel>
                {resume.experiences.map((entry, index) => (
                  <Card key={entry.id} style={{ gap: 13 }}>
                    <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
                      <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 14 }}>خبرة {index + 1}</Text>
                      <Pressable accessibilityRole="button" accessibilityLabel="حذف الخبرة" onPress={() => removeExperience(entry.id)} style={{ padding: 5 }}>
                        <Ionicons name="trash-outline" size={18} color={palette.muted} />
                      </Pressable>
                    </View>
                    <Field label="المسمّى الوظيفي" placeholder="مثال: أخصائي تسويق" value={entry.title} onChangeText={(title) => updateExperience(entry.id, { title })} />
                    <Field label="جهة العمل" placeholder="اسم الشركة أو الجهة" value={entry.company} onChangeText={(company) => updateExperience(entry.id, { company })} />
                    <Field label="الفترة" placeholder="مثال: 2022 – 2025" value={entry.period} onChangeText={(period) => updateExperience(entry.id, { period })} />
                    <Field label="المهام والإنجازات" placeholder="اذكر أبرز مسؤولياتك أو نتيجة حققتها…" value={entry.details} onChangeText={(details) => updateExperience(entry.id, { details })} multiline inputProps={{ maxLength: 800 }} />
                  </Card>
                ))}
                {!resume.experiences.length ? <Text style={{ color: palette.muted, fontFamily: body, fontSize: 14, lineHeight: 22, textAlign: "right" }}>ما عندك خبرة سابقة؟ عادي، تقدر تتجاوز الخطوة وتضيفها لاحقًا.</Text> : null}
                <PrimaryButton label="إضافة خبرة" icon="add" tone="outline" onPress={addExperience} />
              </View>
            ) : null}

            {step === 2 ? (
              <View style={{ gap: 12 }}>
                <SectionLabel trailing={<Text style={{ color: palette.muted, fontFamily: body, fontSize: 12 }}>اختياري</Text>}>التعليم والمؤهلات</SectionLabel>
                {resume.education.map((entry, index) => (
                  <Card key={entry.id} style={{ gap: 13 }}>
                    <View style={{ flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" }}>
                      <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 14 }}>مؤهل {index + 1}</Text>
                      <Pressable accessibilityRole="button" accessibilityLabel="حذف المؤهل" onPress={() => removeEducation(entry.id)} style={{ padding: 5 }}>
                        <Ionicons name="trash-outline" size={18} color={palette.muted} />
                      </Pressable>
                    </View>
                    <Field label="الدرجة أو المؤهل" placeholder="مثال: بكالوريوس إدارة أعمال" value={entry.degree} onChangeText={(degree) => updateEducation(entry.id, { degree })} />
                    <Field label="الجامعة أو المؤسسة" placeholder="اسم الجامعة أو المعهد" value={entry.institution} onChangeText={(institution) => updateEducation(entry.id, { institution })} />
                    <Field label="الفترة" placeholder="مثال: 2018 – 2022" value={entry.period} onChangeText={(period) => updateEducation(entry.id, { period })} />
                    <Field label="تفاصيل إضافية" placeholder="مرتبة الشرف، مشروع التخرج، أو معلومات مهمة…" value={entry.details} onChangeText={(details) => updateEducation(entry.id, { details })} multiline inputProps={{ maxLength: 500 }} />
                  </Card>
                ))}
                {!resume.education.length ? <Text style={{ color: palette.muted, fontFamily: body, fontSize: 14, lineHeight: 22, textAlign: "right" }}>أضف مؤهلك الدراسي، أو تجاوز الخطوة إذا أردت.</Text> : null}
                <PrimaryButton label="إضافة مؤهل" icon="add" tone="outline" onPress={addEducation} />
              </View>
            ) : null}

            {step === 3 ? (
              <Card style={{ gap: 16 }}>
                <Text style={{ color: palette.ink, fontFamily: medium, fontSize: 15, textAlign: "right", lineHeight: 23 }}>
                  اكتب مهاراتك مفصولة بفاصلة، مثل: التواصل، إدارة الوقت، Excel.
                </Text>
                <Field
                  label="مهاراتك"
                  placeholder="التواصل، إدارة المشاريع، Excel…"
                  value={skillsText}
                  onChangeText={setSkillsDraft}
                  multiline
                  inputProps={{ maxLength: 600, onBlur: commitSkills }}
                />
                {resume.skills.length ? (
                  <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 8 }}>
                    {resume.skills.map((skill, index) => (
                      <View key={`${skill}-${index}`} style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 16, backgroundColor: palette.peachLight }}>
                        <Text style={{ color: palette.clay, fontFamily: medium, fontSize: 12 }}>{skill}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}
                <View style={{ padding: 14, borderRadius: 16, backgroundColor: "#F3F5EE", gap: 4 }}>
                  <Text style={{ color: palette.green, fontFamily: bold, fontSize: 14 }}>نصيحة صغيرة</Text>
                  <Text style={{ color: palette.ink, fontFamily: body, fontSize: 13, lineHeight: 21, textAlign: "right" }}>
                    اختَر المهارات المرتبطة بالوظيفة التي تستهدفها، وابدأ بالأقوى.
                  </Text>
                </View>
              </Card>
            ) : null}

            {error ? <Text accessibilityRole="alert" style={{ color: palette.clayDark, fontFamily: medium, fontSize: 13, textAlign: "right" }}>{error}</Text> : null}
          </ScrollView>

          <View style={{ flexDirection: "row-reverse", gap: 10, paddingHorizontal: 20, paddingVertical: 12, borderTopWidth: 1, borderTopColor: palette.border, backgroundColor: palette.background }}>
            {step > 0 ? <View style={{ flex: 1 }}><PrimaryButton label="السابق" icon="arrow-forward" tone="outline" onPress={goBack} /></View> : null}
            <View style={{ flex: 1 }}>
              <PrimaryButton label={step === steps.length - 1 ? "معاينة سيرتك" : "التالي"} icon={step === steps.length - 1 ? "eye-outline" : "arrow-back"} onPress={goNext} />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}
