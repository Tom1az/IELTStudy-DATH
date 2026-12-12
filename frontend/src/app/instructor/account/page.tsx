"use client";

import { PageHeader } from "@/components/ui";
import { AccountPanel } from "@/components/account/AccountPanel";
import { BackButton } from "@/components/layout/BackButton";

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <BackButton fallback="/instructor" className="mb-4" />
      <PageHeader eyebrow="Account" title="Your account" />
      <AccountPanel />
    </div>
  );
}
