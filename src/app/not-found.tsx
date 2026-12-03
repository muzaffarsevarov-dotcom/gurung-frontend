import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";

export default function NotFound() {
  return (
    <EmptyState
      className="mt-6"
      icon={<Compass className="size-6" aria-hidden />}
      title="Page not found"
      description="The page you are looking for does not exist or has moved."
      action={<ButtonLink href="/board">Go to the Board</ButtonLink>}
    />
  );
}
