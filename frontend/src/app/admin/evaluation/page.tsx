"use client";

import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { adminApi } from "@/lib/api";
import { useAsync } from "@/lib/hooks";
import { cx } from "@/lib/format";
import { ErrorState, PageHeader, PageLoader, Select, StatCard } from "@/components/ui";

const STRATEGIES = [
  { id: "hybrid", label: "BKT recommender (ours)" },
  { id: "sequential", label: "Sequential curriculum" },
  { id: "popularity", label: "Most popular lessons" },
] as const;

const pct = (v: number | null) => (v === null ? "—" : `${v > 0 ? "+" : ""}${v}%`);

/** The advanced component's evidence: the simulated A/B comparison and real click data. */
export default function EvaluationPage() {
  const [seed, setSeed] = useState(42);
  const [learners, setLearners] = useState(200);
  const { data, error, loading, reload } = useAsync(() => adminApi.evaluation({ seed, learners }), [seed, learners]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader eyebrow="Admin" title="Recommender evaluation">
        Simulated learners follow the BKT model with the fitted parameters; each strategy picks what they study for 40 steps.
        The targets come from the proposal: learning gain at least 15% above the sequential curriculum, and at least 20% less study time.
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="w-36"><Select label="Random seed" value={String(seed)} onChange={(e) => setSeed(Number(e.target.value))}>
          {[42, 7, 2026, 31337].map((s) => <option key={s} value={s}>{s}</option>)}
        </Select></div>
        <div className="w-44"><Select label="Simulated learners" value={String(learners)} onChange={(e) => setLearners(Number(e.target.value))}>
          {[100, 200, 500].map((n) => <option key={n} value={n}>{n}</option>)}
        </Select></div>
      </div>

      {error ? <ErrorState error={error} onRetry={reload} /> : loading || !data ? <PageLoader label="Running the simulation…" /> : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { label: "Learning gain vs sequential", value: data.simulation.targets.learningGainVsSequentialPercent, target: data.simulation.targets.learningGainTargetPercent, met: data.simulation.targets.learningGainMet },
              { label: "Study time saved vs sequential", value: data.simulation.targets.timeReductionVsSequentialPercent, target: data.simulation.targets.timeReductionTargetPercent, met: data.simulation.targets.timeReductionMet },
            ].map((t) => (
              <div key={t.label} className="card flex items-center gap-4 p-5">
                {t.met ? <CheckCircle2 className="h-8 w-8 shrink-0 text-success" aria-hidden /> : <XCircle className="h-8 w-8 shrink-0 text-danger" aria-hidden />}
                <div>
                  <p className="text-sm text-ink-muted">{t.label}</p>
                  <p className="text-2xl font-extrabold">{pct(t.value)}</p>
                  <p className="text-xs text-ink-muted">Target: at least {t.target}% · {t.met ? "met" : "not met"}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="table-base min-w-[720px]">
              <thead><tr><th>Strategy</th><th>Normalised gain</th><th>Precision@3</th><th>MRR</th><th>Time used (min)</th><th>Reached full mastery</th></tr></thead>
              <tbody>
                {STRATEGIES.map((s) => {
                  const r = data.simulation.strategies[s.id];
                  return (
                    <tr key={s.id} className={cx(s.id === "hybrid" && "bg-brand-tint/40")}>
                      <td className="font-semibold">{s.label}</td>
                      <td className="tabular-nums">{r.normalizedGain.toFixed(3)}</td>
                      <td className="tabular-nums">{r.precisionAt3.toFixed(3)}</td>
                      <td className="tabular-nums">{r.mrr.toFixed(3)}</td>
                      <td className="tabular-nums">{r.censoredTimeMinutes}</td>
                      <td className="tabular-nums">{r.reachedMasteryRate}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-ink-muted">
            {data.simulation.learners} learners, seed {data.simulation.seed}, {data.simulation.maxSteps} steps each. Time is capped at the step limit,
            so it measures pace rather than time to full mastery. Simulated learners follow the same model the recommender uses, which favours it: see docs/EVALUATION.md.
          </p>

          <h2 className="mb-3 mt-10 text-xl font-extrabold">Real usage</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Recommendations served" value={data.live.recommendationsServed} sub={`in ${data.live.batches} batches`} />
            <StatCard label="Opened" value={data.live.clickThroughRatePercent === null ? "—" : `${data.live.clickThroughRatePercent}%`} sub={`${data.live.clicked} clicks`} />
            <StatCard label="MRR of opened items" value={data.live.mrr === null ? "—" : data.live.mrr.toFixed(2)} sub="1 = learners open the first suggestion" />
          </div>
        </>
      )}
    </div>
  );
}
