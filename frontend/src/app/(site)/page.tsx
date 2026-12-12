"use client";

import Link from "next/link";
import { catalogApi } from "@/lib/api";
import { useAsync } from "@/lib/hooks";
import { useAuth } from "@/lib/auth-context";
import { LEVEL_ENTRY, LEVEL_THEME, cx } from "@/lib/format";
import { SKILL_CATEGORIES } from "@/lib/types";
import { SkillChip, Skeleton } from "@/components/ui";
import { SkillTile } from "@/components/learning/SkillIcon";
import { SiteFooter } from "@/components/layout/SiteHeader";

const SKILL_COPY = {
  listening: "Four recordings, from everyday talk to lectures. Practise form completion, maps and multiple choice.",
  reading: "Skim, scan and locate answers. Drill True / False / Not Given, matching and completion tasks.",
  writing: "Describe graphs for Task 1 and build clear arguments for Task 2, with model answers and checklists.",
  speaking: "Rehearse Parts 1 to 3 with cue cards, useful phrases and pronunciation tips.",
};

const STEPS = [
  { title: "Learn", text: "A short video and written notes explain one question type or skill, with a worked example." },
  { title: "Practise", text: "Right after the lesson, answer IELTS-style questions on the same skill, timed or untimed." },
  { title: "Review", text: "Check answers with explanations, then see your progress by skill and level." },
];

const BARS = [
  { level: 1, name: "Foundation", band: LEVEL_ENTRY[1].band, h: "h-[150px] md:h-[188px]", cls: "bg-vanilla text-ink", lab: "text-vanilla-ink" },
  { level: 2, name: "Intermediate", band: LEVEL_ENTRY[2].band, h: "h-[215px] md:h-[288px]", cls: "bg-brand text-white", lab: "text-white" },
  { level: 3, name: "Advanced", band: LEVEL_ENTRY[3].band, h: "h-[280px] md:h-[388px]", cls: "bg-ink text-white", lab: "text-white" },
];

export default function LandingPage() {
  const { user } = useAuth();
  const { data } = useAsync(() => catalogApi.list(), []);
  const courses = data ? ([1, 2, 3].map((lv) => data.courses.find((c) => c.level === lv)).filter(Boolean) as typeof data.courses) : undefined;

  return (
    <>
      {/* Hero */}
      <section className="container grid items-end gap-12 pt-14 md:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="pb-2 lg:pb-14">
          <p className="eyebrow mb-5">IELTS Academic · 4 skills · 3 levels</p>
          <h1 className="text-[34px] font-extrabold leading-[1.05] tracking-[-0.01em] text-ink sm:text-5xl lg:text-[60px] [overflow-wrap:anywhere]">
            Climb from Band 4 to Band 7, one skill at a time.
          </h1>
          <p className="mt-6 max-w-[580px] text-[17px] leading-relaxed text-ink-muted">
            Enroll in the level that fits you today. Every level trains Listening, Reading, Writing and Speaking, and lessons come with IELTS-style quizzes.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/courses" className="btn-primary px-6 py-3">Browse courses</Link>
            {user?.role === "learner" && user.placementDone ? (
              <Link href="/my-learning" className="btn-outline px-6 py-3">Go to my learning</Link>
            ) : (
              <Link href={user ? "/placement" : "/register?next=/placement"} className="btn-outline px-6 py-3">Take the placement quiz</Link>
            )}
          </div>
        </div>
        <div className="flex items-end gap-3 md:gap-4" aria-hidden>
          {BARS.map((b) => (
            <div key={b.level} className={cx("flex min-w-0 flex-1 flex-col justify-end rounded-t-xl p-3 sm:p-4 md:p-5", b.h, b.cls)}>
              <p className={cx("text-[10px] font-semibold uppercase tracking-eyebrow md:text-[11px]", b.level === 1 ? "text-vanilla-ink" : "text-white")}>Level {b.level}</p>
              <p className={cx("mt-1 break-words text-[15px] font-bold leading-tight sm:text-lg md:text-[22px]", b.level === 1 && "text-vanilla-ink")}>{b.name}</p>
              <p className={cx("mt-1 text-xs md:text-[13px]", b.level === 1 ? "text-vanilla-ink" : "text-white/90")}>{b.band}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Levels */}
      <section className="container pb-0 pt-16 md:pt-20" aria-labelledby="levels-h">
        <div className="mb-6 flex flex-col justify-between gap-2 md:flex-row md:items-end">
          <h2 id="levels-h" className="text-[28px] font-extrabold text-ink md:text-[34px]">Choose the level that fits you today</h2>
          <Link href={user ? "/placement" : "/register?next=/placement"} className="text-sm font-semibold text-brand hover:underline">Not sure? Take the placement quiz →</Link>
        </div>
        <div className="grid gap-4 pb-1 md:grid-cols-3 md:gap-5">
          {!courses
            ? [1, 2, 3].map((i) => <Skeleton key={i} className="h-[300px]" />)
            : courses.map((c) => (
                <article key={c.id} className="flex min-h-[300px] flex-col rounded-2xl border border-line bg-white p-6 md:min-h-[340px]">
                  <span className={cx("pill w-fit px-2.5 py-1 text-[11px]", LEVEL_THEME[c.level].badge)}>Level {c.level}</span>
                  <h3 className="mt-3 text-[26px] font-extrabold text-ink">{c.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">{c.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {SKILL_CATEGORIES.map((s) => <SkillChip key={s} skill={s} />)}
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-8 text-sm">
                    <span className="text-ink-muted">{c.lessonCount} lessons</span>
                    <Link href={`/courses/${c.id}`} className="font-semibold text-brand hover:underline" aria-label={`View ${c.title}`}>View course →</Link>
                  </div>
                </article>
              ))}
          {!user && courses && courses.length === 0 && (
            <p className="text-sm text-ink-muted md:col-span-3">
              <Link href="/login" className="link">Log in</Link> or <Link href="/register" className="link">create an account</Link> to see the courses.
            </p>
          )}
        </div>
      </section>

      {/* Four skills */}
      <section className="border-y border-line bg-white pb-14 pt-12 md:pt-14" aria-labelledby="skills-h">
        <div className="container">
          <h2 id="skills-h" className="text-[28px] font-extrabold text-ink md:text-[34px]">Four skills, trained the way IELTS tests them</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SKILL_CATEGORIES.map((s) => (
              <div key={s} className="rounded-2xl border border-line bg-ivory p-5 md:p-6">
                <SkillTile skill={s} size={40} />
                <h3 className="mt-4 text-xl font-extrabold capitalize text-ink">{s}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{SKILL_COPY[s]}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How lessons work */}
      <section className="container py-16 md:py-20" aria-labelledby="how-h">
        <h2 id="how-h" className="text-[28px] font-extrabold text-ink md:text-[34px]">How every lesson works</h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">{i + 1}</span>
              <div>
                <h3 className="text-xl font-extrabold text-ink">{s.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <SiteFooter withLogo />
    </>
  );
}
