"use client";

import { Send } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { FormAlert, Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { api, isApiError, getErrorMessage } from "@/lib/api";
import type { Application, Post } from "@/types";

const PITCH_MIN = 20;
const PITCH_MAX = 2000;

interface ApplyModalProps {
  open: boolean;
  onClose: () => void;
  post: Pick<Post, "id" | "title" | "author">;
  /** Called after a successful application. */
  onApplied: (application: Application) => void;
  /** Called when the server says the user had already applied (409). */
  onAlreadyApplied?: () => void;
}

type Errors = Partial<Record<"pitch" | "portfolioUrl" | "telegram", string>>;

function validate(pitch: string, portfolioUrl: string, telegram: string): Errors {
  const errors: Errors = {};
  if (pitch.trim().length < PITCH_MIN) errors.pitch = `Tell the author a bit more (at least ${PITCH_MIN} characters).`;
  if (portfolioUrl.trim() !== "" && !/^https?:\/\/\S+\.\S+/i.test(portfolioUrl.trim())) {
    errors.portfolioUrl = "Enter a full link starting with https://";
  }
  if (telegram.trim() !== "" && !/^@?[A-Za-z0-9_]{5,32}$/.test(telegram.trim())) {
    errors.telegram = "Enter a valid Telegram handle, e.g. @username.";
  }
  return errors;
}

export function ApplyModal({ open, onClose, post, onApplied, onAlreadyApplied }: ApplyModalProps) {
  const { user } = useAuth();
  const toast = useToast();
  const formId = useId();
  const [pitch, setPitch] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [telegram, setTelegram] = useState(user?.telegram ?? "");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const nextErrors = validate(pitch, portfolioUrl, telegram);
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const application = await api.applications.apply(post.id, {
        pitch: pitch.trim(),
        portfolioUrl: portfolioUrl.trim() || undefined,
        telegram: telegram.trim() || undefined,
      });
      toast.success("Application sent", `${post.author.fullName} will see your pitch.`);
      setPitch("");
      setPortfolioUrl("");
      onApplied(application);
      onClose();
    } catch (error) {
      if (isApiError(error) && error.isConflict) {
        toast.info("You have already applied to this post.");
        onAlreadyApplied?.();
        onClose();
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
      onClose={onClose}
      preventClose={isSubmitting}
      title="Apply to this post"
      description={post.title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            isLoading={isSubmitting}
            disabled={isSubmitting}
            leftIcon={<Send className="size-4" aria-hidden />}
          >
            {isSubmitting ? "Sending…" : "Send application"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormAlert message={formError} />
        <Textarea
          label="Your pitch"
          required
          data-autofocus
          value={pitch}
          onChange={(event) => setPitch(event.target.value)}
          maxLength={PITCH_MAX}
          rows={6}
          placeholder="Why are you a good fit? Mention relevant experience and when you can start."
          error={errors.pitch}
        />
        <Input
          label="Portfolio link"
          optional
          type="url"
          inputMode="url"
          autoComplete="url"
          value={portfolioUrl}
          onChange={(event) => setPortfolioUrl(event.target.value)}
          placeholder="https://"
          error={errors.portfolioUrl}
        />
        <Input
          label="Telegram"
          optional
          value={telegram}
          onChange={(event) => setTelegram(event.target.value)}
          placeholder="@username"
          autoCapitalize="none"
          autoCorrect="off"
          error={errors.telegram}
        />
      </form>
    </Modal>
  );
}
