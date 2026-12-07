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

export function buildResumeHtml(resume: ResumeDocument): string {
  const classic = resume.template === "classic";
  const accent = classic ? "#17324D" : "#9A4F4A";
  const accentSoft = classic ? "#E8EEF2" : "#F9E9E1";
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

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${text(resume.fullName) || "السيرة الذاتية"}</title>
<style>
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { color: #332824; font: 14px/1.8 Tajawal, "Noto Naskh Arabic", Arial, sans-serif; direction: rtl; margin: 0; }
  header { border-bottom: 3px solid ${accent}; padding: 0 0 16px; margin-bottom: 22px; }
  h1 { color: ${accent}; font-size: 28px; line-height: 1.35; margin: 0 0 5px; }
  .role { color: #66554E; font-size: 17px; font-weight: 600; margin-bottom: 8px; }
  .contact { color: #776860; font-size: 11px; }
  .summary { background: ${accentSoft}; border-radius: 10px; padding: 12px 15px; margin: 18px 0 22px; }
  h2 { color: ${accent}; font-size: 16px; border-right: 3px solid ${accent}; padding-right: 9px; margin: 22px 0 9px; }
  .entry { margin: 0 0 13px; page-break-inside: avoid; }
  .entry-head { display: flex; justify-content: space-between; gap: 16px; }
  .entry-head strong { font-size: 14px; }
  .entry-head span, .sub { color: #776860; font-size: 12px; }
  p { margin: 4px 0 0; white-space: normal; }
  .skills { display: flex; flex-wrap: wrap; gap: 7px; }
  .skill { background: ${accentSoft}; color: ${accent}; border-radius: 20px; padding: 3px 10px; font-size: 12px; }
  .empty { color: #887A72; }
</style>
</head>
<body>
  <header>
    <h1>${text(resume.fullName) || "اسمك هنا"}</h1>
    <div class="role">${text(resume.jobTitle) || "المسمى الوظيفي"}</div>
    ${contact ? `<div class="contact">${contact}</div>` : ""}
  </header>
  ${summary ? `<section class="summary">${summary.replace(/\n/g, "<br>")}</section>` : ""}
  ${experiences ? `<section><h2>الخبرات المهنية</h2>${experiences}</section>` : ""}
  ${education ? `<section><h2>التعليم</h2>${education}</section>` : ""}
  ${skills.length ? `<section><h2>المهارات</h2><div class="skills">${skills.map((skill) => `<span class="skill">${escapeHtml(skill)}</span>`).join("")}</div></section>` : ""}
  ${!summary && !experiences && !education && !skills.length ? `<p class="empty">أضف تفاصيلك في التطبيق لتظهر هنا.</p>` : ""}
</body>
</html>`;
}
