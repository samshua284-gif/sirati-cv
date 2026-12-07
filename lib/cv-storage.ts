import AsyncStorage from "@react-native-async-storage/async-storage";

import { createBlankResume, type ResumeDocument } from "@/lib/cv-types";

const STORAGE_KEY = "siraticv.resume.v1";

export async function loadResume(): Promise<ResumeDocument> {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (!stored) return createBlankResume();

  try {
    const parsed = JSON.parse(stored) as Partial<ResumeDocument>;
    const blank = createBlankResume();
    return {
      ...blank,
      ...parsed,
      experiences: Array.isArray(parsed.experiences) ? parsed.experiences : [],
      education: Array.isArray(parsed.education) ? parsed.education : [],
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      template: parsed.template === "classic" ? "classic" : "warm",
    };
  } catch {
    return createBlankResume();
  }
}

export async function saveResume(resume: ResumeDocument): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(resume));
}

export async function clearResume(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
