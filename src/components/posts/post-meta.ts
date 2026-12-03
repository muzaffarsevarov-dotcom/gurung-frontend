import type { BadgeTone } from "@/components/ui/Badge";
import type { PostCategory, PostFormat } from "@/types";

export const CATEGORY_TONES: Record<PostCategory, BadgeTone> = {
  collaboration: "indigo",
  project: "sky",
  mentorship: "violet",
  event: "amber",
  task: "slate",
};

export const FORMAT_TONES: Record<PostFormat, BadgeTone> = {
  remote: "emerald",
  tashkent: "sky",
  hybrid: "violet",
};
