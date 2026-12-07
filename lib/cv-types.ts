export type ResumeTemplate = "warm" | "classic";

export interface ExperienceEntry {
  id: string;
  title: string;
  company: string;
  period: string;
  details: string;
}

export interface EducationEntry {
  id: string;
  degree: string;
  institution: string;
  period: string;
  details: string;
}

export interface ResumeDocument {
  id: string;
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  city: string;
  summary: string;
  photoUri: string | null;
  documentImages: string[];
  experiences: ExperienceEntry[];
  education: EducationEntry[];
  skills: string[];
  template: ResumeTemplate;
  /** Accent preset key from lib/cv-appearance, or null for the template's colour. */
  accentKey: string | null;
  /** Document font-size multiplier: one of FONT_SCALES (0.9 / 1 / 1.15). */
  fontScale: number;
  updatedAt: string;
}

function createId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createExperience(): ExperienceEntry {
  return { id: createId(), title: "", company: "", period: "", details: "" };
}

export function createEducation(): EducationEntry {
  return { id: createId(), degree: "", institution: "", period: "", details: "" };
}

export function createBlankResume(): ResumeDocument {
  return {
    id: createId(),
    fullName: "",
    jobTitle: "",
    email: "",
    phone: "",
    city: "",
    summary: "",
    photoUri: null,
    documentImages: [],
    experiences: [],
    education: [],
    skills: [],
    template: "warm",
    accentKey: null,
    fontScale: 1,
    updatedAt: new Date().toISOString(),
  };
}

export function getResumeProgress(resume: ResumeDocument): number {
  const completeSections = [
    Boolean(resume.fullName.trim() && resume.jobTitle.trim()),
    resume.experiences.some((entry) => entry.title.trim() && entry.company.trim()),
    resume.education.some((entry) => entry.degree.trim() && entry.institution.trim()),
    resume.skills.length > 0,
  ].filter(Boolean).length;

  return Math.round((completeSections / 4) * 100);
}

export function hasResumeContent(resume: ResumeDocument): boolean {
  return Boolean(
      resume.fullName.trim() ||
      resume.jobTitle.trim() ||
      resume.email.trim() ||
      resume.phone.trim() ||
      resume.city.trim() ||
      resume.summary.trim() ||
      resume.photoUri ||
      resume.documentImages.length ||
      resume.experiences.length ||
      resume.education.length ||
      resume.skills.length,
  );
}
