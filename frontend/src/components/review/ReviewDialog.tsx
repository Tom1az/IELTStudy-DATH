"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api";
import { Modal, Spinner, TextArea } from "@/components/ui";

/** Approve (optional comment) or request changes (feedback required) for a course or a lesson. */
export function ReviewDialog({ target, decision, onClose, onSubmit }: {
  target: string; decision: "approve" | "reject"; onClose: () => void; onSubmit: (feedback: string) => Promise<void>;
}) {
  const [feedback, setFeedback] = useState("");
  const [err, setErr] = useState<string>();
  const [pending, setPending] = useState(false);
  const approve = decision === "approve";

  const submit = async () => {
    if (!approve && !feedback.trim()) { setErr("Tell the instructor what to change."); return; }
    setPending(true);
    setErr(undefined);
    try {
      await onSubmit(feedback);
    } catch (e) {
      setErr(e instanceof ApiError && e.fields?.feedback ? e.fields.feedback : (e as Error).message);
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={approve ? `Approve ${target}?` : `Request changes to ${target}`}
      footer={<><button className="btn-ghost" onClick={onClose}>Cancel</button><button className={approve ? "btn-primary" : "btn-danger"} onClick={submit} disabled={pending}>{pending && <Spinner className="h-4 w-4" />}{approve ? "Approve" : "Send feedback"}</button></>}>
      <p className="mb-4 text-sm text-ink-muted">{approve ? "Learners see it immediately. A comment is optional." : "The instructor sees this message and can submit again after editing."}</p>
      <TextArea label={approve ? "Comment (optional)" : "What needs to change"} value={feedback} onChange={(e) => setFeedback(e.target.value)} error={err} />
    </Modal>
  );
}
