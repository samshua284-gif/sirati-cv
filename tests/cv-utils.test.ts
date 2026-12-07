import { describe, expect, it } from "vitest";

import { createBlankResume, getResumeProgress, hasResumeContent } from "../lib/cv-types";
import { buildResumeHtml } from "../lib/pdf-template";

describe("resume document helpers", () => {
  it("starts with an empty draft and zero progress", () => {
    const resume = createBlankResume();
    expect(getResumeProgress(resume)).toBe(0);
    expect(hasResumeContent(resume)).toBe(false);
  });

  it("counts the four core sections toward completion", () => {
    const resume = {
      ...createBlankResume(),
      fullName: "نورة أحمد",
      jobTitle: "مصممة منتجات",
      experiences: [{ id: "e1", title: "مصممة", company: "شركة", period: "2022–2025", details: "" }],
      education: [{ id: "d1", degree: "بكالوريوس", institution: "جامعة", period: "2018–2022", details: "" }],
      skills: ["التواصل"],
    };
    expect(getResumeProgress(resume)).toBe(100);
    expect(hasResumeContent(resume)).toBe(true);
  });

  it("produces an RTL Arabic PDF document and escapes user-provided HTML", () => {
    const resume = {
      ...createBlankResume(),
      fullName: "<script>alert('x')</script>",
      jobTitle: "مديرة مشاريع",
      summary: "خبرة في قيادة الفرق & تطوير المنتجات",
      template: "classic" as const,
      skills: ["تحليل <بيانات>", "التواصل"],
    };
    const html = buildResumeHtml(resume);
    expect(html).toContain('<html lang="ar" dir="rtl">');
    expect(html).toContain("#17324D");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("تحليل &lt;بيانات&gt;");
    expect(html).not.toContain("<script>alert");
  });
});
