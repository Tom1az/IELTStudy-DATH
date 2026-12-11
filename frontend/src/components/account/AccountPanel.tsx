"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authApi, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Avatar, Select, Spinner, StatusPill, TextInput, useToast } from "@/components/ui";
import { fmtDate } from "@/lib/format";

const BANDS = [5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];

/**
 * The account card and the profile form (name, and a learner's target band). Staff get a
 * "Log out" button on the card, since their pages have no learner header menu.
 */
export function AccountPanel() {
  const { user, setUser, logout } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [form, setForm] = useState({ name: user!.name, targetBand: user!.targetBand });
  const [pending, setPending] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setErrs({});
    try {
      setUser(await authApi.updateProfile(form));
      toast("Profile saved.");
    } catch (x) {
      if (x instanceof ApiError && x.fields) setErrs(x.fields);
      else toast((x as Error).message, "error");
    } finally {
      setPending(false);
    }
  };

  const u = user!;
  const staff = u.role !== "learner";
  return (
    <>
      <div className="card mb-6 flex flex-wrap items-center gap-4 p-5">
        <Avatar name={u.name} size={56} />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold">{u.name}</p>
          <p className="text-sm text-ink-muted">{u.email} · Joined {fmtDate(u.createdAt)}</p>
        </div>
        <StatusPill tone="blue">{u.role}</StatusPill>
        {u.role === "learner" && u.placementDone && <StatusPill tone="green">Placement done</StatusPill>}
        {staff && (
          <button type="button" className="btn-outline btn-sm" onClick={() => { logout(); router.push("/"); }}>
            <LogOut className="h-3.5 w-3.5" /> Log out
          </button>
        )}
      </div>

      <section className="card p-6" aria-labelledby="p-h">
        <h2 id="p-h" className="text-xl font-extrabold">Profile</h2>
        <form className="mt-4 space-y-4" onSubmit={save}>
          <TextInput label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errs.name} />
          {u.role === "learner" && (
            <Select label="Target band" value={form.targetBand} onChange={(e) => setForm({ ...form, targetBand: Number(e.target.value) })} error={errs.targetBand}>
              {/* 0 means no target has been set yet */}
              {form.targetBand === 0 && <option value={0} disabled>Choose a band…</option>}
              {BANDS.map((b) => <option key={b} value={b}>Band {b.toFixed(1)}</option>)}
            </Select>
          )}
          <button className="btn-dark" disabled={pending}>{pending && <Spinner className="h-4 w-4" />}Save profile</button>
        </form>
      </section>
    </>
  );
}
