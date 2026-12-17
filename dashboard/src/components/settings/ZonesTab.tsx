import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Circle, Tooltip, useMap, useMapEvents } from "react-leaflet";
import { Map as MapIcon, MapPin, MapPinPlus, Pencil, Trash2, X } from "lucide-react";
import { useCreateZone, useDeleteZone, useUpdateZone, useZones } from "@/api/hooks";
import type { ZoneUsage } from "@/api/mock";
import { BaseMap, FitBounds } from "@/components/map/BaseMap";
import { Badge, Button, Card, ConfirmDialog, DataTable, ErrorState, Field, IconButton, Input, Modal, Switch, type Column } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label } from "@/lib/labels";
import { SettingsCard } from "./fields";

/** Radius drawn around a zone's center on the maps (zones are points in the sample data). */
const ZONE_RADIUS_M = 1600;

type Editing = { mode: "create"; lat: number; lng: number } | { mode: "edit"; zone: ZoneUsage };

const usageOf = (z: ZoneUsage) => z.orders + z.riders + z.customers + z.stores;

/** Settings → Zones: switch zones on and off, rename them, add one by clicking the map, delete unused ones. */
export function ZonesTab() {
  const { t, lang } = useI18n();
  const f = useFormat();
  const zones = useZones();
  const update = useUpdateZone();
  const remove = useDeleteZone();
  const [placing, setPlacing] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [deleting, setDeleting] = useState<ZoneUsage | null>(null);
  const [focus, setFocus] = useState<string | null>(null);

  const list = zones.data;
  const active = list?.filter((z) => z.active).length ?? 0;

  const toggle = (z: ZoneUsage, on: boolean) =>
    update.mutate(
      { id: z.id, patch: { active: on } },
      {
        onSuccess: () => toast.success(t(on ? "settings.zoneActivated" : "settings.zoneDeactivated", { name: z.name[lang] })),
        onError: () => toast.error(t("settings.zoneSaveFailed")),
      },
    );

  const confirmDelete = () => {
    if (!deleting) return;
    const name = deleting.name[lang];
    remove.mutate(deleting.id, {
      onSuccess: () => {
        toast.success(t("settings.zoneDeleted", { name }));
        setDeleting(null);
      },
      onError: (e) => toast.error(e instanceof Error ? e.message : t("settings.zoneSaveFailed")),
    });
  };

  const columns: Column<ZoneUsage>[] = [
    {
      key: "zone",
      header: t("settings.zoneCol"),
      cell: (z) => (
        <button type="button" onClick={() => setFocus(z.id)} className={cn("flex min-w-0 items-center gap-3 text-start", !z.active && "opacity-60")}>
          <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg ring-1 ring-inset", z.active ? "bg-brand-soft text-brand ring-brand/15" : "bg-subtle text-ink-3 ring-line")}>
            <MapPin className="size-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-ink">{z.name[lang]}</span>
            <span className="block truncate text-xs text-ink-3" dir={lang === "en" ? "rtl" : "ltr"}>
              {z.name[lang === "en" ? "ar" : "en"]}
            </span>
          </span>
        </button>
      ),
    },
    {
      key: "usage",
      header: t("settings.zoneUsage"),
      showFrom: "md",
      cell: (z) =>
        usageOf(z) === 0 ? (
          <span className="text-[13px] text-ink-3">{t("settings.zoneUnused")}</span>
        ) : (
          <span className="block min-w-0">
            <span className="block text-[13px] text-ink-2">{t("settings.zoneUsageOrders", { orders: f.number(z.orders) })}</span>
            <span className="block text-xs text-ink-3">{t("settings.zoneUsageValue", { riders: f.number(z.riders), customers: f.number(z.customers), stores: f.number(z.stores) })}</span>
          </span>
        ),
    },
    {
      key: "active",
      header: t("common.status"),
      width: "140px",
      cell: (z) => (
        <div className="flex items-center gap-2.5">
          <Switch checked={z.active} onChange={(v) => toggle(z, v)} disabled={update.isPending && update.variables?.id === z.id} id={`zone-${z.id}`} />
          <label htmlFor={`zone-${z.id}`} className="text-[13px] text-ink-2">
            {label(t, "zoneState", z.active ? "active" : "inactive")}
          </label>
        </div>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">{t("common.actions")}</span>,
      align: "end",
      width: "96px",
      cell: (z) => {
        const used = usageOf(z) > 0;
        return (
          <div className="flex justify-end gap-1">
            <IconButton label={t("settings.zoneEdit", { name: z.name[lang] })} size="icon-sm" onClick={() => setEditing({ mode: "edit", zone: z })}>
              <Pencil />
            </IconButton>
            <span title={used ? t("settings.zoneInUse") : undefined}>
              <IconButton
                label={t("settings.zoneDelete", { name: z.name[lang] })}
                size="icon-sm"
                disabled={used}
                onClick={() => setDeleting(z)}
                className="text-ink-3 hover:bg-danger-soft hover:text-danger disabled:hover:bg-transparent disabled:hover:text-ink-3"
              >
                <Trash2 />
              </IconButton>
            </span>
          </div>
        );
      },
    },
  ];

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <SettingsCard
        icon={<MapIcon />}
        title={t("settings.zonesTitle")}
        subtitle={list ? t("settings.zonesSubtitle", { n: f.number(list.length), active: f.number(active) }) : t("common.loading")}
        actions={
          <Button icon={<MapPinPlus />} onClick={() => setPlacing(true)} disabled={!list || placing}>
            {t("settings.zoneAdd")}
          </Button>
        }
      >
        {zones.isError ? (
          <ErrorState onRetry={() => zones.refetch()} />
        ) : (
          <DataTable columns={columns} rows={list} rowKey={(z) => z.id} loading={zones.isLoading} skeletonRows={8} className="rounded-b-2xl" />
        )}
      </SettingsCard>

      <Card className="overflow-hidden xl:sticky xl:top-20">
        <BaseMap
          className={cn("h-[420px] xl:h-[560px]", placing && "[&_.leaflet-container]:cursor-crosshair!")}
          label={t("settings.zonesMapLabel")}
          overlay={
            <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-center">
              {placing ? (
                <div role="status" className="pointer-events-auto flex items-center gap-2 rounded-full bg-ink py-1.5 ps-3.5 pe-1.5 text-[13px] font-medium text-canvas shadow-pop">
                  <MapPinPlus className="size-4" aria-hidden />
                  {t("settings.zonePlaceHint")}
                  <IconButton label={t("common.cancel")} size="icon-sm" onClick={() => setPlacing(false)} className="size-7 text-canvas hover:bg-white/15 hover:text-canvas">
                    <X />
                  </IconButton>
                </div>
              ) : (
                <p className="rounded-full bg-surface/90 px-3 py-1 text-xs text-ink-2 shadow-sm ring-1 ring-line backdrop-blur">{t("settings.zonesMapHint")}</p>
              )}
            </div>
          }
        >
          {list && <FitBounds points={list.map((z) => [z.lat, z.lng])} fitKey={list.length ? "ready" : "empty"} padding={32} maxZoom={12} />}
          {list?.map((z) => (
            <Circle
              // className is only read when the circle is created, so a status change remounts it.
              key={`${z.id}-${z.active}`}
              center={[z.lat, z.lng]}
              radius={ZONE_RADIUS_M}
              className={z.active ? "stroke-[var(--brand)] fill-[var(--brand)]" : "stroke-[var(--ink-3)] fill-[var(--ink-3)]"}
              pathOptions={{
                weight: focus === z.id ? 3 : 1.5,
                fillOpacity: z.active ? 0.16 : 0.06,
                dashArray: z.active ? undefined : "4 4",
              }}
              eventHandlers={{ click: () => !placing && setEditing({ mode: "edit", zone: z }) }}
            >
              <Tooltip direction="top" offset={[0, -6]} permanent={focus === z.id}>
                <span className={cn(!z.active && "opacity-70")}>
                  {z.name[lang]}
                  {!z.active && ` · ${label(t, "zoneState", "inactive")}`}
                </span>
              </Tooltip>
            </Circle>
          ))}
          <MapClicks
            enabled={placing}
            onPick={(lat, lng) => {
              setPlacing(false);
              setEditing({ mode: "create", lat, lng });
            }}
          />
          <FocusZone zone={list?.find((z) => z.id === focus)} />
        </BaseMap>
      </Card>

      {editing && <ZoneModal editing={editing} onClose={() => setEditing(null)} />}

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        loading={remove.isPending}
        danger
        title={t("settings.zoneDeleteTitle", { name: deleting?.name[lang] ?? "" })}
        description={t("settings.zoneDeleteBody")}
        confirmLabel={t("common.delete")}
      />
    </div>
  );
}

function MapClicks({ enabled, onPick }: { enabled: boolean; onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      if (enabled) onPick(Math.round(e.latlng.lat * 10_000) / 10_000, Math.round(e.latlng.lng * 10_000) / 10_000);
    },
  });
  return null;
}

/** Pans to the zone picked in the list. */
function FocusZone({ zone }: { zone?: ZoneUsage }) {
  const map = useMap();
  useEffect(() => {
    if (zone) map.flyTo([zone.lat, zone.lng], Math.max(map.getZoom(), 12), { duration: 0.6 });
  }, [map, zone]);
  return null;
}

function ZoneModal({ editing, onClose }: { editing: Editing; onClose: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const create = useCreateZone();
  const update = useUpdateZone();
  const initial = editing.mode === "edit" ? editing.zone.name : { en: "", ar: "" };
  const [en, setEn] = useState(initial.en);
  const [ar, setAr] = useState(initial.ar);
  const [touched, setTouched] = useState(false);
  const lat = editing.mode === "edit" ? editing.zone.lat : editing.lat;
  const lng = editing.mode === "edit" ? editing.zone.lng : editing.lng;
  const enErr = touched && !en.trim() ? t("settings.errRequired") : undefined;
  const arErr = touched && !ar.trim() ? t("settings.errRequired") : undefined;
  const pending = create.isPending || update.isPending;

  const submit = () => {
    setTouched(true);
    if (!en.trim() || !ar.trim()) return;
    const name = { en: en.trim(), ar: ar.trim() };
    const done = {
      onSuccess: () => {
        toast.success(t(editing.mode === "create" ? "settings.zoneCreated" : "settings.zoneSaved", { name: name.en }));
        onClose();
      },
      onError: (e: Error) => toast.error(e.message || t("settings.zoneSaveFailed")),
    };
    if (editing.mode === "create") create.mutate({ name, lat, lng }, done);
    else update.mutate({ id: editing.zone.id, patch: { name } }, done);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={editing.mode === "create" ? t("settings.zoneAddTitle") : t("settings.zoneEditTitle")}
      description={editing.mode === "create" ? t("settings.zoneAddBody") : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} loading={pending}>
            {editing.mode === "create" ? t("settings.zoneAdd") : t("common.saveChanges")}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Field label={t("settings.zoneNameEn")} htmlFor="zone-en" error={enErr}>
          <Input id="zone-en" dir="ltr" lang="en" className="text-start" value={en} onChange={(e) => setEn(e.target.value)} invalid={!!enErr} autoFocus maxLength={40} />
        </Field>
        <Field label={t("settings.zoneNameAr")} htmlFor="zone-ar" error={arErr}>
          <Input id="zone-ar" dir="rtl" lang="ar" className="text-start" value={ar} onChange={(e) => setAr(e.target.value)} invalid={!!arErr} maxLength={40} />
        </Field>
        <div className="flex items-center justify-between gap-3 rounded-xl bg-subtle/70 px-3.5 py-2.5 text-[13px]">
          <span className="text-ink-3">{t("settings.zoneCoords")}</span>
          <span dir="ltr" className="tabular text-ink-2">
            {f.number(lat, 4)}, {f.number(lng, 4)}
          </span>
        </div>
        {editing.mode === "edit" && !editing.zone.active && (
          <Badge tone="neutral" className="self-start">
            {label(t, "zoneState", "inactive")}
          </Badge>
        )}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
