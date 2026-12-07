import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { ScreenContainer } from "@/components/screen-container";
import { PdfConverter } from "@/components/cv/pdf-converter";
import { PhotoCropper, type PhotoSource } from "@/components/cv/photo-cropper";
import type { CropRect } from "@/lib/photo-crop-math";
import { Card, Field, palette, PrimaryButton, ProgressBar, SectionLabel } from "@/components/cv/ui";
import { deleteFile, persistPickedFile, saveJpegDataUrl } from "@/lib/cv-files";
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

  const [attachNote, setAttachNote] = useState("");
  const [pendingPdfUri, setPendingPdfUri] = useState<string | null>(null);
  const [cropSource, setCropSource] = useState<PhotoSource | null>(null);
  const [convertProgress, setConvertProgress] = useState<{ received: number; total: number } | null>(null);
  const convertedUrisRef = useRef<string[]>([]);
  const convertAddedRef = useRef(0);
  const pendingTempRef = useRef<string | null>(null);

  const clearPending = () => {
    if (pendingTempRef.current) {
      deleteFile(pendingTempRef.current);
      pendingTempRef.current = null;
    }
    setPendingPdfUri(null);
    setConvertProgress(null);
  };

  // Idle timeout: a conversion counts as stuck only when no new page has
  // arrived for a while — a big file may take minutes but keeps progressing,
  // and the pages that already arrived stay saved either way.
  useEffect(() => {
    if (!pendingPdfUri) return;
    const timer = setTimeout(() => {
      clearPending();
      setAttachNote("توقّف التحويل في المنتصف. الصفحات التي اكتملت محفوظة في مرفقاتك، وإن بقيت صفحات قسّم الملف وارفعه على دفعتين.");
    }, 150000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPdfUri, convertProgress]);

  const pickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError("نحتاج إذن الوصول إلى الصور لاختيار صورتك الشخصية.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 1,
    });
    if (result.canceled || !result.assets?.length) return;
    try {
      // Normalize first (orientation baked in, capped at 1600px) so the
      // cropper's coordinates match the pixels exactly, then let the user
      // frame the photo in our own editor — nothing is saved until «تم».
      const picked = result.assets[0];
      const saveOptions = { compress: 0.92, format: ImageManipulator.SaveFormat.JPEG };
      const processed =
        picked.width && picked.width > 1600
          ? await ImageManipulator.manipulateAsync(picked.uri, [{ resize: { width: 1600 } }], saveOptions)
          : await ImageManipulator.manipulateAsync(picked.uri, [], saveOptions);
      setError("");
      setCropSource({ uri: processed.uri, width: processed.width, height: processed.height });
    } catch {
      setError("تعذّر فتح الصورة. حاول مرة ثانية.");
    }
  };

  const handleCropDone = async (rect: CropRect) => {
    if (!cropSource) return;
    try {
      const cropped = await ImageManipulator.manipulateAsync(
        cropSource.uri,
        [{ crop: rect }, { resize: { width: 600, height: 600 } }],
        { compress: 0.9, format: ImageManipulator.SaveFormat.JPEG },
      );
      const saved = await persistPickedFile(cropped.uri, "photo", "jpg");
      if (resume.photoUri) deleteFile(resume.photoUri);
      setError("");
      updateResume({ photoUri: saved });
    } catch {
      setError("تعذّر حفظ الصورة. حاول مرة ثانية.");
    }
    setCropSource(null);
  };

  const removePhoto = () => {
    if (resume.photoUri) deleteFile(resume.photoUri);
    updateResume({ photoUri: null });
  };

  const pickPdf = async () => {
    if (pendingPdfUri) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.length) return;
      setAttachNote("جارٍ تحويل صفحات الملف إلى صور…");
      convertedUrisRef.current = [...resume.documentImages];
      convertAddedRef.current = 0;
      setConvertProgress({ received: 0, total: 0 });
      // Persist the pick first: the converter reads the file directly from
      // disk instead of receiving it as one giant in-memory string.
      const savedUri = await persistPickedFile(result.assets[0].uri, "upload", "pdf");
      pendingTempRef.current = savedUri;
      setPendingPdfUri(savedUri);
    } catch {
      setConvertProgress(null);
      setAttachNote("تعذّر فتح الملف. تأكد أنه ملف PDF وحاول ثانية.");
    }
  };

  const handlePdfPage = async (image: string, _index: number, total: number) => {
    try {
      const uri = await saveJpegDataUrl(image, "doc");
      convertedUrisRef.current = [...convertedUrisRef.current, uri];
      convertAddedRef.current += 1;
      updateResume({ documentImages: convertedUrisRef.current });
      setConvertProgress((current) => ({ received: (current?.received ?? 0) + 1, total: total || current?.total || 0 }));
    } catch {
      // A single failed page must not kill the rest of the conversion.
    }
  };

  const handlePdfDone = (totalPages = 0) => {
    const added = convertAddedRef.current;
    clearPending();
    if (!added) {
      setAttachNote("لم نجد صفحات قابلة للتحويل في هذا الملف.");
      return;
    }
    const base = `اكتمل التحويل: أُضيفت ${added} ${added === 1 ? "صفحة" : "صفحات"} إلى مرفقات سيرتك.`;
    setAttachNote(
      totalPages > added
        ? `${base} تنبيه: ملفك فيه ${totalPages} صفحة، والحدّ الأقصى للتحويل 30 صفحة — بقيت ${totalPages - added} صفحة لم تُضف؛ ارفعها في ملف منفصل إن احتجتها.`
        : base,
    );
  };

  const handlePdfError = () => {
    clearPending();
    setAttachNote("تعذّر تحويل هذا الملف. تأكد أنه PDF سليم وحاول ثانية.");
  };

  const removeDocumentImage = (uri: string) => {
    deleteFile(uri);
    updateResume({ documentImages: resume.documentImages.filter((item) => item !== uri) });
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
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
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

          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 16 }}>
            <View style={{ gap: 4, alignItems: "flex-start", marginTop: 4 }}>
              <Text style={{ color: palette.clay, fontFamily: bold, fontSize: 13 }}>الخطوة 0{step + 1}</Text>
              <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 25 }}>{steps[step]?.title}</Text>
              <Text style={{ color: palette.muted, fontFamily: body, fontSize: 14 }}>{steps[step]?.hint}</Text>
            </View>

            {step === 0 ? (
              <Card style={{ gap: 14 }}>
                <View style={{ gap: 10 }}>
                  <Text style={{ color: palette.muted, fontFamily: medium, fontSize: 12, textAlign: "right" }}>الصورة الشخصية</Text>
                  <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 12 }}>
                    {resume.photoUri ? (
                      <Image source={{ uri: resume.photoUri }} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: palette.peachLight }} />
                    ) : (
                      <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: palette.peachLight, alignItems: "center", justifyContent: "center" }}>
                        <Ionicons name="person-outline" size={30} color={palette.clay} />
                      </View>
                    )}
                    <View style={{ flex: 1, gap: 7 }}>
                      <Pressable accessibilityRole="button" onPress={() => void pickPhoto()} style={{ alignSelf: "flex-start", paddingHorizontal: 14, paddingVertical: 9, borderRadius: 13, borderWidth: 1, borderColor: palette.clay }}>
                        <Text style={{ color: palette.clay, fontFamily: medium, fontSize: 13 }}>{resume.photoUri ? "تغيير الصورة" : "إضافة صورة شخصية"}</Text>
                      </Pressable>
                      {resume.photoUri ? (
                        <Pressable accessibilityRole="button" onPress={removePhoto} style={{ alignSelf: "flex-start", paddingHorizontal: 6, paddingVertical: 2 }}>
                          <Text style={{ color: palette.muted, fontFamily: body, fontSize: 12 }}>إزالة الصورة</Text>
                        </Pressable>
                      ) : (
                        <Text style={{ color: palette.muted, fontFamily: body, fontSize: 11, lineHeight: 17, textAlign: "right" }}>تظهر صورتك في أعلى سيرتك بالمقاس المناسب.</Text>
                      )}
                    </View>
                  </View>
                </View>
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
                <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: palette.border, paddingTop: 14 }}>
                  <Text style={{ color: palette.ink, fontFamily: bold, fontSize: 15, textAlign: "right" }}>مرفقات PDF</Text>
                  <Text style={{ color: palette.muted, fontFamily: body, fontSize: 13, lineHeight: 20, textAlign: "right" }}>
                    ارفع شهاداتك أو مستنداتك كملف PDF، وستتحول صفحاته تلقائيًا إلى صور تُضاف في نهاية سيرتك.
                  </Text>
                  <PrimaryButton label={pendingPdfUri ? "جارٍ تحويل الصفحات…" : "رفع ملف PDF"} icon="document-attach-outline" tone="outline" onPress={() => void pickPdf()} />
                  {resume.documentImages.length ? (
                    <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 9 }}>
                      {resume.documentImages.map((uri) => (
                        <View key={uri} style={{ width: 62 }}>
                          <Image source={{ uri }} style={{ width: 62, height: 84, borderRadius: 9, borderWidth: 1, borderColor: palette.border, backgroundColor: "#F5F1EC" }} resizeMode="cover" />
                          <Pressable accessibilityRole="button" accessibilityLabel="حذف الصفحة" onPress={() => removeDocumentImage(uri)} style={{ position: "absolute", top: -6, left: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: palette.clay, alignItems: "center", justifyContent: "center" }}>
                            <Ionicons name="close" size={13} color={palette.white} />
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {pendingPdfUri ? (
                    <Text style={{ color: palette.green, fontFamily: medium, fontSize: 12, lineHeight: 19, textAlign: "right" }}>
                      {convertProgress && convertProgress.received
                        ? `جارٍ التحويل… وصلت ${convertProgress.received}${convertProgress.total ? ` من ${convertProgress.total}` : ""} صفحات حتى الآن.`
                        : "جارٍ التحويل… بدأنا بالصفحة الأولى."}
                    </Text>
                  ) : attachNote ? (
                    <Text style={{ color: palette.green, fontFamily: medium, fontSize: 12, lineHeight: 19, textAlign: "right" }}>{attachNote}</Text>
                  ) : null}
                </View>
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
      {pendingPdfUri ? <PdfConverter pdfUri={pendingPdfUri} onPage={(image, index, total) => void handlePdfPage(image, index, total)} onDone={handlePdfDone} onError={handlePdfError} /> : null}
      {cropSource ? <PhotoCropper source={cropSource} onCancel={() => setCropSource(null)} onDone={(rect) => void handleCropDone(rect)} /> : null}
    </ScreenContainer>
  );
}
