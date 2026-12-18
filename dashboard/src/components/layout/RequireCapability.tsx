import type { ReactNode } from "react";
import { ArrowLeft, ShieldX } from "lucide-react";
import { ButtonLink, Card, EmptyState } from "@/components/ui";
import { useT } from "@/i18n/context";
import { label } from "@/lib/labels";
import { useCan, type Capability } from "@/lib/permissions";
import { useSession } from "@/lib/session";

/** Friendly "no access" state for pages and panels the signed-in role can't open. */
export function NoAccess({ className, compact }: { className?: string; compact?: boolean }) {
  const t = useT();
  const { user } = useSession();
  const role = user ? label(t, "role", user.role) : "";
  const body = t("common.noAccessBody", { role });
  if (compact) return <EmptyState className={className} icon={<ShieldX />} title={t("common.noAccessTitle")} body={body} />;
  return (
    <Card className={className}>
      <EmptyState
        icon={<ShieldX />}
        title={t("common.noAccessTitle")}
        body={body}
        action={
          <ButtonLink to="/" variant="secondary" icon={<ArrowLeft className="rtl:rotate-180" />}>
            {t("common.backToOverview")}
          </ButtonLink>
        }
      />
    </Card>
  );
}

/** Renders `children` only when the signed-in role has `cap`. */
export function RequireCapability({ cap, children }: { cap: Capability; children: ReactNode }) {
  const can = useCan();
  return can(cap) ? children : <NoAccess />;
}
