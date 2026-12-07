import { resolveAccent, sanitizeFontScale } from "./cv-appearance";
import type { ResumeDocument } from "./cv-types";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const text = (value: string | undefined) => (value?.trim() ? escapeHtml(value.trim()) : "");

export interface ResumeHtmlAssets {
  /** Personal photo as a data URL; falls back to the stored file URI. */
  photo?: string;
  /** Attachment page images as data URLs, in the same order as resume.documentImages. */
  documents?: string[];
}

export function buildResumeHtml(resume: ResumeDocument, assets?: ResumeHtmlAssets): string {
  const preset = resolveAccent(resume);
  const accent = preset.accent;
  const accentSoft = preset.soft;
  const scale = sanitizeFontScale(resume.fontScale);
  const fs = (px: number) => `${Math.round(px * scale * 10) / 10}px`;
  const contact = [resume.city, resume.phone, resume.email].filter((value) => value.trim()).map(text).join("　•　");
  const summary = text(resume.summary);
  const skills = resume.skills.map((skill) => skill.trim()).filter(Boolean);
  const experiences = resume.experiences
    .filter((item) => item.title.trim() || item.company.trim() || item.details.trim())
    .map(
      (item) => `<article class="entry"><div class="entry-head"><strong>${text(item.title)}</strong><span>${text(item.period)}</span></div><div class="sub">${text(item.company)}</div>${item.details.trim() ? `<p>${text(item.details).replace(/\n/g, "<br>")}</p>` : ""}</article>`,
    )
    .join("");
  const education = resume.education
    .filter((item) => item.degree.trim() || item.institution.trim() || item.details.trim())
    .map(
      (item) => `<article class="entry"><div class="entry-head"><strong>${text(item.degree)}</strong><span>${text(item.period)}</span></div><div class="sub">${text(item.institution)}</div>${item.details.trim() ? `<p>${text(item.details).replace(/\n/g, "<br>")}</p>` : ""}</article>`,
    )
    .join("");

  const photoSrc = assets?.photo ?? resume.photoUri ?? "";
  const documentSrcs = resume.documentImages.map((uri, index) => assets?.documents?.[index] ?? uri);

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${text(resume.fullName) || "السيرة الذاتية"}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { color: #332824; font: ${fs(14)}/1.8 Tajawal, "Noto Naskh Arabic", Arial, sans-serif; direction: rtl; margin: 0; }
  header { border-bottom: 3px solid ${accent}; padding: 0 0 16px; margin-bottom: 22px; }
  .head-row { display: flex; align-items: center; gap: 16px; }
  .head-text { flex: 1; }
  .photo { width: 88px; height: 88px; border-radius: 50%; object-fit: cover; border: 2px solid ${accentSoft}; }
  .attachments { page-break-before: always; }
  .doc-page { display: block; width: 100%; margin: 0 0 10mm; border: 1px solid #E5DDD6; page-break-inside: avoid; }
  h1 { color: ${accent}; font-size: ${fs(28)}; line-height: 1.35; margin: 0 0 5px; }
  .role { color: #66554E; font-size: ${fs(17)}; font-weight: 600; margin-bottom: 8px; }
  .contact { color: #776860; font-size: ${fs(11)}; }
  .summary { background: ${accentSoft}; border-radius: 10px; padding: 12px 15px; margin: 18px 0 22px; }
  h2 { color: ${accent}; font-size: ${fs(16)}; border-right: 3px solid ${accent}; padding-right: 9px; margin: 22px 0 9px; }
  .entry { margin: 0 0 13px; page-break-inside: avoid; }
  .entry-head { display: flex; justify-content: space-between; gap: 16px; }
  .entry-head strong { font-size: ${fs(14)}; }
  .entry-head span, .sub { color: #776860; font-size: ${fs(12)}; }
  p { margin: 4px 0 0; white-space: normal; }
  .skills { display: flex; flex-wrap: wrap; gap: 7px; }
  .skill { background: ${accentSoft}; color: ${accent}; border-radius: 20px; padding: 3px 10px; font-size: ${fs(12)}; }
  .empty { color: #887A72; }
</style>
</head>
<body>
  <header>
    <div class="head-row">
      ${photoSrc ? `<img class="photo" src="${photoSrc}" alt="" />` : ""}
      <div class="head-text">
        <h1>${text(resume.fullName) || "اسمك هنا"}</h1>
        <div class="role">${text(resume.jobTitle) || "المسمى الوظيفي"}</div>
        ${contact ? `<div class="contact">${contact}</div>` : ""}
      </div>
    </div>
  </header>
  ${summary ? `<section class="summary">${summary.replace(/\n/g, "<br>")}</section>` : ""}
  ${experiences ? `<section><h2>الخبرات المهنية</h2>${experiences}</section>` : ""}
  ${education ? `<section><h2>التعليم</h2>${education}</section>` : ""}
  ${skills.length ? `<section><h2>المهارات</h2><div class="skills">${skills.map((skill) => `<span class="skill">${escapeHtml(skill)}</span>`).join("")}</div></section>` : ""}
  ${!summary && !experiences && !education && !skills.length ? `<p class="empty">أضف تفاصيلك في التطبيق لتظهر هنا.</p>` : ""}
  ${documentSrcs.length ? `<section class="attachments"><h2>المرفقات</h2>${documentSrcs.map((src) => `<img class="doc-page" src="${src}" alt="" />`).join("")}</section>` : ""}
</body>
</html>`;
}
