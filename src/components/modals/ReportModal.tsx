"use client";

import { Flag } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FormAlert, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/context/ToastContext";
import { api, getErrorMessage, isApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { REPORT_REASONS, REPORT_REASON_LABELS, type ReportReason, type ReportTargetType } from "@/types";

const REASON_HINTS: Record<ReportReason, string> = {
  spam: "Ads, repeated posts or irrelevant content",
  inappropriate: "Offensive, explicit or hateful content",
  fraud: "Asks for money up front, fake offers, phishing",
  harassment: "Insults, threats or unwanted contact",
  other: "Something else that breaks the rules",
};

export interface ReportTarget {
  type: ReportTargetType;
  id: string;
  /** Post title or user name, shown in the dialog. */
  label: string;
}

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  target: ReportTarget;
}

export function ReportModal({ open, onClose, target }: ReportModalProps) {
  const toast = useToast();
  const formId = useId();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<{ reason?: string; details?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function reset() {
    setReason(null);
    setDetails("");
    setErrors({});
    setFormError(null);
  }

  function close() {
    reset();
    onClose();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors: { reason?: string; details?: string } = {};
    if (!reason) nextErrors.reason = "Choose a reason.";
    if (reason === "other" && details.trim().length < 10) {
      nextErrors.details = "Please describe the problem (at least 10 characters).";
    }
    setErrors(nextErrors);
    setFormError(null);
    if (!reason || Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await api.moderation.report({ targetType: target.type, targetId: target.id, reason, details: details.trim() });
      toast.success("Report sent", "Thanks. Our moderators will review it.");
      close();
    } catch (error) {
      if (isApiError(error) && error.isConflict) {
        toast.info("Already reported", error.message);
        close();
      } else if (isApiError(error) && error.isValidation) {
        setErrors(error.fieldErrors);
        setFormError(Object.keys(error.fieldErrors).length === 0 ? error.message : null);
      } else {
        setFormError(getErrorMessage(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={close}
      preventClose={isSubmitting}
      title={target.type === "post" ? "Report post" : "Report user"}
      description={target.label}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="danger"
            isLoading={isSubmitting}
            disabled={isSubmitting}
            leftIcon={<Flag className="size-4" aria-hidden />}
          >
            {isSubmitting ? "Sending…" : "Send report"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormAlert message={formError} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">
            Reason <span className="text-rose-600">*</span>
          </legend>
          <div className="space-y-2" role="radiogroup">
            {REPORT_REASONS.map((option) => (
              <label
                key={option}
                className={cn(
                  "flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                  reason === option ? "border-rose-300 bg-rose-50" : "border-slate-200 hover:bg-slate-50",
                )}
              >
                <input
                  type="radio"
                  name="reason"
                  value={option}
                  checked={reason === option}
                  onChange={() => {
                    setReason(option);
                    setErrors((current) => ({ ...current, reason: undefined }));
                  }}
                  className="mt-0.5 size-4 accent-rose-600"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-slate-900">{REPORT_REASON_LABELS[option]}</span>
                  <span className="block text-xs text-slate-500">{REASON_HINTS[option]}</span>
                </span>
              </label>
            ))}
          </div>
          {errors.reason ? (
            <p className="mt-1.5 text-sm text-rose-600" role="alert">
              {errors.reason}
            </p>
          ) : null}
        </fieldset>
        <Textarea
          label="Details"
          optional={reason !== "other"}
          required={reason === "other"}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="What happened? Links or quotes help moderators act faster."
          error={errors.details}
        />
      </form>
    </Modal>
  );
}
