import { useMemo, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import {
  Bike,
  Building2,
  Download,
  History,
  KeyRound,
  LifeBuoy,
  Map as MapIcon,
  Megaphone,
  Package,
  Settings2,
  Store,
  TicketPercent,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useAudit, useAuditActors, useFetchAllAudit } from "@/api/hooks";
import type { AuditEntry, AuditTargetType } from "@/api/types";
import { Button, DataTable, DebouncedSearch, EmptyState, ErrorState, Input, Pagination, Select, type Column } from "@/components/ui";
import { useT, type TFunction } from "@/i18n/context";
import { downloadCsv } from "@/lib/csv";
import { useFormat, type Format } from "@/lib/format";
import { label } from "@/lib/labels";
import { oneOf, useUrlParams } from "@/lib/url-state";
import { SettingsCard } from "./fields";

const PAGE_SIZE = 15;

const AUDIT_CATEGORIES: AuditTargetType[] = ["order", "rider", "customer", "store", "payout", "ticket", "promotion", "broadcast", "settings", "zone", "team", "session"];

const TARGET_ICON: Record<AuditTargetType, LucideIcon> = {
  order: Package,
  rider: Bike,
  customer: User,
  store: Store,
  payout: Wallet,
  ticket: LifeBuoy,
  promotion: TicketPercent,
  broadcast: Megaphone,
  settings: Settings2,
  zone: MapIcon,
  team: Users,
  session: KeyRound,
};

/** Where a target opens in the console (only the ones with a page). */
const targetHref = (e: AuditEntry): string | null => {
  const { type, id, label: l } = e.target;
  if (type === "order") return `/orders/${id}`;
  if (type === "rider") return `/riders/${id}`;
  if (type === "customer") return `/customers?q=${encodeURIComponent(l)}`;
  if (type === "store") return `/stores?q=${encodeURIComponent(l)}`;
  if (type === "ticket") return `/support?q=${encodeURIComponent(l)}`;
  if (type === "promotion") return "/promotions";
  if (type === "broadcast") return "/broadcasts";
  return null;
};

const SETTINGS_SECTION: Record<string, string> = { general: "settings.tabGeneral", pricing: "settings.tabPricing", notifications: "settings.tabNotifications" };

/** Human details for an entry: status, amount, reason, and the free-text value some actions carry. */
function auditDetails(e: AuditEntry, t: TFunction, f: Format): string[] {
  const m = e.meta;
  if (!m) return [];
  const out: string[] = [];
  if (m.status) out.push(label(t, m.status.group, m.status.value));
  if (m.text) {
    if (e.action === "order.assigned") out.push(t("audit.toRider", { name: m.text }));
    else if (e.action === "order.created") out.push(t("audit.forCustomer", { name: m.text }));
    else if (e.action === "rider.documentReviewed") out.push(label(t, "docs", m.text === "approved" ? "approved" : "rejected"));
    else if (e.action === "settings.updated")
      out.push(
        m.text
          .split(",")
          .map((s) => (SETTINGS_SECTION[s] ? t(SETTINGS_SECTION[s]) : s))
          .join(" · "),
      );
    else if (e.action === "broadcast.sent" || e.action === "broadcast.scheduled") out.push(t("audit.recipients", { n: f.number(Number(m.text) || 0) }));
    else out.push(m.text);
  }
  if (m.amount != null) out.push(e.action === "order.cancelled" ? t("audit.feeKept", { amount: f.money(m.amount, 2) }) : f.money(m.amount, 2));
  if (m.reason) out.push(`“${m.reason}”`);
  return out;
}

/** Settings → Activity log: who did what and when. Filters live in the URL (?actor=&cat=&from=&to=&q=&page=). */
export function ActivityTab() {
  const t = useT();
  const f = useFormat();
  const [params, setParams] = useUrlParams();
  const actor = params.get("actor") ?? "all";
  const cat = oneOf(params.get("cat"), AUDIT_CATEGORIES, "all");
  const from = params.get("from") ?? "";
  const to = params.get("to") ?? "";
  const q = params.get("q") ?? "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const filters = { actor, category: cat, from: from || undefined, to: to || undefined, q: q || undefined };

  const log = useAudit({ ...filters, page, pageSize: PAGE_SIZE });
  const actors = useAuditActors();
  const fetchAll = useFetchAllAudit();
  const [exporting, setExporting] = useState(false);
  const hasFilters = actor !== "all" || cat !== "all" || !!from || !!to || !!q;
  const clear = () => setParams({ actor: null, cat: null, from: null, to: null, q: null, page: null });

  const exportCsv = async () => {
    setExporting(true);
    try {
      const all = await fetchAll(filters);
      downloadCsv(`apex-aora-activity-${new Date().toISOString().slice(0, 10)}`, [
        [t("audit.colWhen"), t("audit.colActor"), t("settings.role"), t("audit.colAction"), t("audit.colTargetType"), t("audit.colTarget"), t("audit.colDetails")],
        ...all.items.map((e) => [
          e.at,
          e.actor.name,
          label(t, "role", e.actor.role),
          t(`audit.act.${e.action}`),
          label(t, "auditCat", e.target.type),
          e.target.label,
          auditDetails(e, t, f).join(" · "),
        ]),
      ]);
    } catch {
      toast.error(t("audit.exportFailed"));
    } finally {
      setExporting(false);
    }
  };

  const columns: Column<AuditEntry>[] = useMemo(
    () => [
      {
        key: "when",
        header: t("audit.colWhen"),
        width: "150px",
        cell: (e) => (
          <time dateTime={e.at} title={f.fullDateTime(e.at)} className="tabular block text-[13px] whitespace-nowrap text-ink-2">
            {f.dateTime(e.at)}
          </time>
        ),
      },
      {
        key: "actor",
        header: t("audit.colActor"),
        showFrom: "md",
        cell: (e) => (
          <div className="min-w-0">
            <span className="block truncate text-[13px] font-medium text-ink">{e.actor.name}</span>
            <span className="block truncate text-xs text-ink-3">{label(t, "role", e.actor.role)}</span>
          </div>
        ),
      },
      {
        key: "action",
        header: t("audit.colAction"),
        cell: (e) => {
          const Icon = TARGET_ICON[e.target.type];
          const href = targetHref(e);
          const details = auditDetails(e, t, f);
          return (
            <div className="flex min-w-0 items-start gap-3">
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-subtle text-ink-2 ring-1 ring-line ring-inset">
                <Icon className="size-4" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] text-ink">
                  <span className="font-medium">{t(`audit.act.${e.action}`)}</span>
                  <span className="text-ink-3"> · </span>
                  {href ? (
                    <Link to={href} className="font-medium text-brand underline-offset-2 hover:underline">
                      <bdi>{e.target.label}</bdi>
                    </Link>
                  ) : (
                    <bdi className="text-ink-2">{e.target.label}</bdi>
                  )}
                </p>
                {details.length > 0 && <p className="mt-0.5 line-clamp-2 text-xs text-ink-3">{details.join(" · ")}</p>}
                <p className="mt-0.5 text-xs text-ink-3 md:hidden">
                  {e.actor.name} · {label(t, "role", e.actor.role)}
                </p>
              </div>
            </div>
          );
        },
      },
    ],
    [t, f],
  );

  return (
    <SettingsCard
      icon={<History />}
      title={t("audit.title")}
      subtitle={t("audit.subtitle")}
      actions={
        <Button variant="secondary" icon={<Download />} onClick={exportCsv} loading={exporting} disabled={!log.data?.total}>
          {t("common.exportCsv")}
        </Button>
      }
    >
      <div className="flex flex-col gap-3 px-5 pb-4 lg:flex-row lg:flex-wrap lg:items-end">
        <DebouncedSearch className="lg:max-w-xs lg:flex-1" value={q} onChange={(v) => setParams({ q: v || null, page: null })} placeholder={t("audit.search")} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:flex lg:items-center">
          <Select
            aria-label={t("audit.filterActor")}
            className="lg:w-44"
            value={actor}
            onChange={(e) => setParams({ actor: e.target.value === "all" ? null : e.target.value, page: null })}
            options={[{ value: "all", label: t("audit.allActors") }, ...(actors.data ?? (actor !== "all" ? [actor] : [])).map((a) => ({ value: a, label: a }))]}
          />
          <Select
            aria-label={t("audit.filterType")}
            className="lg:w-44"
            value={cat}
            onChange={(e) => setParams({ cat: e.target.value === "all" ? null : e.target.value, page: null })}
            options={[{ value: "all", label: t("audit.allTypes") }, ...AUDIT_CATEGORIES.map((c) => ({ value: c, label: label(t, "auditCat", c) }))]}
          />
          <label className="flex flex-col gap-1 text-xs text-ink-3">
            {t("audit.from")}
            <Input type="date" value={from} max={to || undefined} onChange={(e) => setParams({ from: e.target.value || null, page: null })} className="lg:w-40" />
          </label>
          <label className="flex flex-col gap-1 text-xs text-ink-3">
            {t("audit.to")}
            <Input type="date" value={to} min={from || undefined} onChange={(e) => setParams({ to: e.target.value || null, page: null })} className="lg:w-40" />
          </label>
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" className="self-start lg:self-auto" onClick={clear}>
            {t("common.clearFilters")}
          </Button>
        )}
      </div>

      {log.isError ? (
        <ErrorState className="border-t border-line" onRetry={() => log.refetch()} />
      ) : (
        <>
          <DataTable
            className="border-t border-line"
            columns={columns}
            rows={log.data?.items}
            rowKey={(e) => e.id}
            loading={log.isLoading}
            stale={log.isPlaceholderData}
            skeletonRows={8}
            empty={
              <EmptyState
                icon={<Building2 />}
                title={t("audit.emptyTitle")}
                body={hasFilters ? t("common.noResultsBody") : t("audit.emptyBody")}
                action={
                  hasFilters ? (
                    <Button variant="secondary" size="sm" onClick={clear}>
                      {t("common.clearFilters")}
                    </Button>
                  ) : undefined
                }
              />
            }
          />
          {log.data && log.data.total > 0 && (
            <Pagination className="rounded-b-2xl border-t border-line" page={log.data.page} pageSize={log.data.pageSize} total={log.data.total} onPageChange={(p) => setParams({ page: p === 1 ? null : p })} />
          )}
        </>
      )}
    </SettingsCard>
  );
}
