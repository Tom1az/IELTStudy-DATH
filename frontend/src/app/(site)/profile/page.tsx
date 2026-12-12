"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RequireRole, homeFor, useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/ui";
import { AccountPanel } from "@/components/account/AccountPanel";
import { BackButton } from "@/components/layout/BackButton";

/** A learner's profile. Instructors and admins have theirs inside their own panel (…/account). */
function ProfileInner() {
  const { user } = useAuth();
  const router = useRouter();
  const staff = user!.role !== "learner";
  useEffect(() => { if (staff) router.replace(`${homeFor(user!.role)}/account`); }, [staff, user, router]);
  if (staff) return null;

  return (
    <div className="container max-w-3xl pb-16 pt-6 md:pt-8">
      <BackButton fallback="/my-learning" className="mb-4" />
      <PageHeader eyebrow="Account" title="Profile" />
      <AccountPanel />
    </div>
  );
}

export default function ProfilePage() {
  return <RequireRole><ProfileInner /></RequireRole>;
}
