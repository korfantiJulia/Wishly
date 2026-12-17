import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/form";
import { signInAsDemo } from "@/lib/actions/auth";

/** One click into a ready-made demo account: no sign-up, no Google. */
export function DemoButton({
  variant = "primary",
  className = "",
}: {
  variant?: "primary" | "secondary";
  className?: string;
}) {
  return (
    <form action={signInAsDemo} className={className}>
      <Button type="submit" variant={variant} className="w-full">
        <Sparkles aria-hidden className="size-4" />
        Try the demo
      </Button>
    </form>
  );
}
