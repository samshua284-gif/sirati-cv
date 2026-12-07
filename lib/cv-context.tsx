import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import { clearResume, loadResume, saveResume } from "@/lib/cv-storage";
import {
  createBlankResume,
  createEducation,
  createExperience,
  getResumeProgress,
  hasResumeContent,
  type EducationEntry,
  type ExperienceEntry,
  type ResumeDocument,
} from "@/lib/cv-types";

type ResumeContextValue = {
  resume: ResumeDocument;
  ready: boolean;
  progress: number;
  hasContent: boolean;
  updateResume: (patch: Partial<ResumeDocument>) => void;
  updateExperience: (id: string, patch: Partial<ExperienceEntry>) => void;
  updateEducation: (id: string, patch: Partial<EducationEntry>) => void;
  addExperience: () => void;
  removeExperience: (id: string) => void;
  addEducation: () => void;
  removeEducation: (id: string) => void;
  resetResume: () => void;
};

const ResumeContext = createContext<ResumeContextValue | null>(null);

export function ResumeProvider({ children }: PropsWithChildren) {
  const [resume, setResume] = useState<ResumeDocument>(createBlankResume);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    loadResume()
      .then((saved) => {
        if (active) setResume(saved);
      })
      .catch(() => {
        if (active) setResume(createBlankResume());
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      void saveResume(resume).catch(() => undefined);
    }, 250);
    return () => clearTimeout(timer);
  }, [ready, resume]);

  const updateResume = useCallback((patch: Partial<ResumeDocument>) => {
    setResume((current) => ({ ...current, ...patch, updatedAt: new Date().toISOString() }));
  }, []);

  const updateExperience = useCallback((id: string, patch: Partial<ExperienceEntry>) => {
    setResume((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      experiences: current.experiences.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    }));
  }, []);

  const updateEducation = useCallback((id: string, patch: Partial<EducationEntry>) => {
    setResume((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      education: current.education.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)),
    }));
  }, []);

  const addExperience = useCallback(() => {
    setResume((current) => ({ ...current, updatedAt: new Date().toISOString(), experiences: [...current.experiences, createExperience()] }));
  }, []);

  const removeExperience = useCallback((id: string) => {
    setResume((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      experiences: current.experiences.filter((entry) => entry.id !== id),
    }));
  }, []);

  const addEducation = useCallback(() => {
    setResume((current) => ({ ...current, updatedAt: new Date().toISOString(), education: [...current.education, createEducation()] }));
  }, []);

  const removeEducation = useCallback((id: string) => {
    setResume((current) => ({
      ...current,
      updatedAt: new Date().toISOString(),
      education: current.education.filter((entry) => entry.id !== id),
    }));
  }, []);

  const resetResume = useCallback(() => {
    const fresh = createBlankResume();
    setResume(fresh);
    void clearResume().catch(() => undefined);
  }, []);

  const value = useMemo(
    () => ({
      resume,
      ready,
      progress: getResumeProgress(resume),
      hasContent: hasResumeContent(resume),
      updateResume,
      updateExperience,
      updateEducation,
      addExperience,
      removeExperience,
      addEducation,
      removeEducation,
      resetResume,
    }),
    [
      resume,
      ready,
      updateResume,
      updateExperience,
      updateEducation,
      addExperience,
      removeExperience,
      addEducation,
      removeEducation,
      resetResume,
    ],
  );

  return <ResumeContext.Provider value={value}>{children}</ResumeContext.Provider>;
}

export function useResume() {
  const context = useContext(ResumeContext);
  if (!context) throw new Error("useResume must be used inside ResumeProvider");
  return context;
}
