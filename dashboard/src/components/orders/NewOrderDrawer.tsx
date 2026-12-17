import { useId, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { CalendarClock, Check, Loader2, Package, PackagePlus, Search, Store as StoreIcon, User, UserPlus, X } from "lucide-react";
import { useCreateOrder, useCustomerSearch, useRidersNearZone, useSettings, useStores, useZones } from "@/api/hooks";
import type { Customer, NewOrderInput, PackageSize, PaymentMethod, ServiceType, Speed, Vehicle } from "@/api/types";
import { TierBadge } from "@/components/badges";
import { DrawerSection, Notice } from "@/components/drawer-parts";
import { Avatar, Button, Drawer, Field, Input, SegmentedControl, Select, Switch, type SelectOption } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";
import { label, SERVICES, VEHICLE_ICON } from "@/lib/labels";
import { etaWindow, quoteOrder, roadKm, VAT_RATE } from "@/lib/pricing";
import { PAYMENT_METHOD_ICON } from "./utils";

type StopDraft = { zoneId: string; address: string; contactName: string; contactPhone: string; notes: string };
const emptyStop: StopDraft = { zoneId: "", address: "", contactName: "", contactPhone: "", notes: "" };
const PHONE = /^\+?[\d\s()-]{7,}$/;
const SIZES: PackageSize[] = ["small", "medium", "large"];

const pad = (n: number) => String(n).padStart(2, "0");
/** `yyyy-mm-ddThh:mm` in local time, for datetime-local inputs. */
/** Whether a datetime-local value is at least `ms` from now (read in event handlers only). */
const isLaterThan = (local: string, ms: number) => Date.parse(local) > Date.now() + ms;
const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * Create an order on a customer's behalf (phone / WhatsApp orders). Priced live with the current pricing settings
 * through the same formula as the fake API (src/lib/pricing.ts). Mount only while open.
 */
export function NewOrderDrawer({ onClose }: { onClose: () => void }) {
  const { t, lang } = useI18n();
  const f = useFormat();
  const uid = useId();
  const id = (k: string) => `${uid}-${k}`;
  const navigate = useNavigate();
  const create = useCreateOrder();
  const settings = useSettings();
  const zones = useZones();
  const stores = useStores({ status: "active", sort: "name", dir: "asc" });

  // ---- form state ----
  const [customerMode, setCustomerMode] = useState<"existing" | "new">("existing");
  const [customerQ, setCustomerQ] = useState("");
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [service, setService] = useState<ServiceType>("send");
  const [storeId, setStoreId] = useState("");
  const [pickup, setPickup] = useState<StopDraft>(emptyStop);
  const [dropoff, setDropoff] = useState<StopDraft>(emptyStop);
  const [vehicle, setVehicle] = useState<Vehicle>("motorcycle");
  const [speed, setSpeed] = useState<Speed>("standard");
  const [size, setSize] = useState<PackageSize>("small");
  const [contents, setContents] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("card");
  const [scheduleOn, setScheduleOn] = useState(false);
  const [scheduleAt, setScheduleAt] = useState(() => toLocalInput(new Date(Date.now() + 2 * 3_600_000)));
  const [minSchedule] = useState(() => toLocalInput(new Date()));
  const [riderId, setRiderId] = useState("");
  const [submitted, setSubmitted] = useState(false);
  // Checked on submit (the clock isn't read during render).
  const [scheduleTooSoon, setScheduleTooSoon] = useState(false);

  const search = useCustomerSearch(customerMode === "existing" && !customer ? customerQ : "");
  const pricing = settings.data?.pricing;
  const general = settings.data?.general;
  const activeZones = useMemo(() => (zones.data ?? []).filter((z) => z.active).sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang)), [zones.data, lang]);
  const store = service === "store" ? stores.data?.find((s) => s.id === storeId) : undefined;
  const pickupZoneId = service === "store" ? (store?.zoneId ?? "") : pickup.zoneId;
  const pickupZone = activeZones.find((z) => z.id === pickupZoneId);
  const dropZone = activeZones.find((z) => z.id === dropoff.zoneId);
  const scheduled = !!general?.allowScheduling && scheduleOn;
  const riders = useRidersNearZone(pickupZoneId || undefined, vehicle, !scheduled);

  // Same distance rule as the API: store (or pickup zone center) → drop-off zone center.
  const from = store ?? pickupZone;
  const km = from && dropZone ? roadKm(from, dropZone) : null;
  const quote = pricing && km != null ? quoteOrder(pricing, { vehicle, speed, service, km }) : null;
  const eta = km != null ? etaWindow(km, speed) : null;

  // Cash only when the business allows it; fall back to card if it was switched off meanwhile.
  const methods: PaymentMethod[] = general?.allowCash === false ? ["card", "wallet"] : ["card", "wallet", "cash"];
  const method = methods.includes(payment) ? payment : "card";
  const walletBalance = customerMode === "existing" ? (customer?.walletBalance ?? 0) : 0;

  // ---- validation (keys translated at render) ----
  const errors: Partial<Record<string, string>> = {};
  if (customerMode === "existing" && !customer) errors.customer = "orders.newErrCustomer";
  if (customerMode === "new") {
    if (newName.trim().length < 2) errors.newName = "orders.newErrName";
    if (!PHONE.test(newPhone.trim())) errors.newPhone = "orders.newErrPhone";
  }
  if (service === "store" && !store) errors.store = "orders.newErrStore";
  const stopErrors = (s: StopDraft, prefix: string, withZone = true) => {
    if (withZone && !s.zoneId) errors[`${prefix}Zone`] = "orders.newErrZone";
    if (s.address.trim().length < 3) errors[`${prefix}Address`] = "orders.newErrAddress";
    if (s.contactName.trim().length < 2) errors[`${prefix}Contact`] = "orders.newErrName";
    if (!PHONE.test(s.contactPhone.trim())) errors[`${prefix}Phone`] = "orders.newErrPhone";
  };
  if (service !== "store") stopErrors(pickup, "pickup");
  stopErrors(dropoff, "dropoff");
  if (contents.trim().length < 2) errors.contents = "orders.newErrContents";
  if (scheduled && (scheduleTooSoon || !scheduleAt)) errors.schedule = "orders.newErrSchedule";
  if (method === "wallet" && quote && walletBalance < quote.total) errors.payment = "orders.newErrWallet";
  const err = (k: string) => (submitted && errors[k] ? t(errors[k]!) : undefined);
  const errorCount = Object.keys(errors).length;

  const contactFromCustomer = (): Pick<StopDraft, "contactName" | "contactPhone"> | null =>
    customerMode === "existing" ? (customer ? { contactName: customer.name, contactPhone: customer.phone } : null) : newName.trim() ? { contactName: newName.trim(), contactPhone: newPhone.trim() } : null;

  const submit = () => {
    setSubmitted(true);
    const tooSoon = scheduled && !isLaterThan(scheduleAt, 15 * 60_000);
    setScheduleTooSoon(tooSoon);
    if (errorCount || tooSoon || !quote) {
      toast.error(t("orders.newFixErrors", { n: Math.max(errorCount + (tooSoon && !errors.schedule ? 1 : 0), 1) }));
      return;
    }
    const stop = (s: StopDraft) => ({ zoneId: s.zoneId, address: s.address.trim(), contactName: s.contactName.trim(), contactPhone: s.contactPhone.trim(), notes: s.notes.trim() || undefined });
    const input: NewOrderInput = {
      customer: customerMode === "existing" ? { id: customer!.id } : { name: newName.trim(), phone: newPhone.trim() },
      service,
      storeId: store?.id,
      pickup: store ? { zoneId: store.zoneId, address: store.address, contactName: store.name, contactPhone: store.phone, notes: pickup.notes.trim() || undefined } : stop(pickup),
      dropoff: stop(dropoff),
      vehicle,
      speed,
      packageSize: size,
      contents: contents.trim(),
      paymentMethod: method,
      scheduledFor: scheduled ? new Date(scheduleAt).toISOString() : undefined,
      riderId: !scheduled && riderId ? riderId : undefined,
    };
    create.mutate(input, {
      onSuccess: (o) => {
        toast.success(t("orders.newCreated", { code: o.code }));
        onClose();
        navigate(`/orders/${o.id}`);
      },
      onError: (e) => toast.error(t("orders.newFailed", { message: e.message })),
    });
  };

  const zoneOptions: SelectOption[] = [{ value: "", label: t("orders.newPickZone") }, ...activeZones.map((z) => ({ value: z.id, label: z.name[lang] }))];
  const loading = settings.isLoading || zones.isLoading;

  return (
    <Drawer
      open
      onClose={() => !create.isPending && onClose()}
      width="max-w-2xl"
      title={t("orders.newTitle")}
      subtitle={t("orders.newSubtitle")}
      footer={
        <>
          <div className="me-auto min-w-0">
            <p className="text-xs text-ink-3">{t("orders.newTotal")}</p>
            <p className="tabular text-lg leading-tight font-semibold text-ink">{quote ? f.money(quote.total) : "—"}</p>
          </div>
          <Button variant="secondary" onClick={onClose} disabled={create.isPending}>
            {t("common.cancel")}
          </Button>
          <Button icon={<PackagePlus />} onClick={submit} loading={create.isPending} disabled={loading}>
            {t("orders.newSubmit")}
          </Button>
        </>
      }
    >
      {loading ? (
        <div className="grid h-60 place-items-center text-ink-3">
          <Loader2 className="size-6 animate-spin" aria-label={t("common.loading")} />
        </div>
      ) : (
        <form
          noValidate
          className="divide-y divide-line"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          {/* Customer */}
          <DrawerSection title={t("orders.customer")}>
            <SegmentedControl<"existing" | "new">
              ariaLabel={t("orders.customer")}
              value={customerMode}
              onChange={setCustomerMode}
              className="mb-4 grid w-full grid-cols-2 [&>button]:justify-center"
              options={[
                { value: "existing", label: t("orders.newExistingCustomer"), icon: <User /> },
                { value: "new", label: t("orders.newNewCustomer"), icon: <UserPlus /> },
              ]}
            />
            {customerMode === "existing" ? (
              customer ? (
                <div className="flex items-center gap-3 rounded-xl border border-brand/30 bg-brand-soft/40 p-3">
                  <Avatar name={customer.name} initials={customer.initials} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{customer.name}</p>
                    <p className="truncate text-xs text-ink-3">
                      <span dir="ltr">{customer.phone}</span> · {t("orders.newWallet", { amount: f.money(customer.walletBalance, 2) })}
                    </p>
                  </div>
                  <TierBadge tier={customer.tier} size="sm" />
                  <Button variant="ghost" size="xs" icon={<X />} onClick={() => setCustomer(null)}>
                    {t("orders.newChange")}
                  </Button>
                </div>
              ) : (
                <Field label={t("orders.newFindCustomer")} htmlFor={id("cq")} error={err("customer")} hint={t("orders.newFindCustomerHint")}>
                  <div>
                    <Input id={id("cq")} icon={<Search />} value={customerQ} onChange={(e) => setCustomerQ(e.target.value)} placeholder={t("orders.newFindCustomerPlaceholder")} autoComplete="off" invalid={!!err("customer")} />
                    {customerQ.trim().length >= 2 && (
                      <ul role="listbox" aria-label={t("orders.newFindCustomer")} className="mt-2 max-h-60 overflow-y-auto rounded-xl border border-line">
                        {search.isFetching && !search.data ? (
                          <li className="px-3 py-3 text-[13px] text-ink-3">{t("common.loading")}</li>
                        ) : !search.data?.length ? (
                          <li className="px-3 py-3 text-[13px] text-ink-3">{t("orders.newNoCustomer")}</li>
                        ) : (
                          search.data.map((c) => (
                            <li key={c.id} role="option" aria-selected={false}>
                              <button type="button" onClick={() => setCustomer(c)} className="flex w-full items-center gap-3 px-3 py-2 text-start hover:bg-subtle">
                                <Avatar name={c.name} initials={c.initials} />
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[13px] font-medium text-ink">{c.name}</span>
                                  <span className="block truncate text-xs text-ink-3" dir="ltr">
                                    {c.phone}
                                  </span>
                                </span>
                                <TierBadge tier={c.tier} size="sm" />
                              </button>
                            </li>
                          ))
                        )}
                      </ul>
                    )}
                  </div>
                </Field>
              )
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={t("common.name")} htmlFor={id("nn")} error={err("newName")}>
                  <Input id={id("nn")} value={newName} onChange={(e) => setNewName(e.target.value)} invalid={!!err("newName")} autoComplete="off" />
                </Field>
                <Field label={t("common.phone")} htmlFor={id("np")} error={err("newPhone")}>
                  <Input id={id("np")} type="tel" dir="ltr" className="text-start" placeholder="+971 50 123 4567" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} invalid={!!err("newPhone")} />
                </Field>
              </div>
            )}
          </DrawerSection>

          {/* Service + route */}
          <DrawerSection title={t("orders.newRouteTitle")}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={t("common.service")} htmlFor={id("service")}>
                <Select id={id("service")} value={service} onChange={(e) => setService(e.target.value as ServiceType)} options={SERVICES.map((s) => ({ value: s, label: label(t, "service", s) }))} />
              </Field>
              {service === "store" && (
                <Field label={t("orders.store")} htmlFor={id("store")} error={err("store")}>
                  <Select
                    id={id("store")}
                    value={storeId}
                    onChange={(e) => setStoreId(e.target.value)}
                    options={[
                      { value: "", label: t("orders.newPickStore") },
                      ...(stores.data ?? []).filter((s) => activeZones.some((z) => z.id === s.zoneId)).map((s) => ({ value: s.id, label: s.name })),
                    ]}
                  />
                </Field>
              )}
            </div>

            {service === "store" ? (
              store && (
                <p className="mt-3 flex items-start gap-2 rounded-xl bg-subtle/70 px-3 py-2.5 text-[13px] text-ink-2">
                  <StoreIcon className="mt-0.5 size-4 shrink-0 text-ink-3" aria-hidden />
                  <span>
                    {t("orders.newStorePickup", { address: store.address })} · <span dir="ltr">{store.phone}</span>
                  </span>
                </p>
              )
            ) : (
              <StopFields
                title={t("orders.pickup")}
                value={pickup}
                onChange={setPickup}
                zoneOptions={zoneOptions}
                idPrefix={id("pu")}
                err={(k) => err(`pickup${k}`)}
                fillContact={contactFromCustomer()}
              />
            )}
            <StopFields
              title={t("orders.dropoff")}
              value={dropoff}
              onChange={setDropoff}
              zoneOptions={zoneOptions}
              idPrefix={id("do")}
              err={(k) => err(`dropoff${k}`)}
              fillContact={contactFromCustomer()}
              withNotes
            />
            {zones.data?.some((z) => !z.active) && <p className="mt-3 text-xs text-ink-3">{t("orders.newInactiveZonesNote")}</p>}
          </DrawerSection>

          {/* Package */}
          <DrawerSection title={t("orders.newPackageTitle")}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label={t("orders.vehicle")}>
                <SegmentedControl<Vehicle>
                  ariaLabel={t("orders.vehicle")}
                  value={vehicle}
                  onChange={(v) => {
                    setVehicle(v);
                    setRiderId("");
                  }}
                  className="grid w-full grid-cols-2 [&>button]:justify-center"
                  options={(["motorcycle", "car"] as const).map((v) => {
                    const Icon = VEHICLE_ICON[v];
                    return { value: v, label: label(t, "vehicle", v), icon: <Icon aria-hidden /> };
                  })}
                />
              </Field>
              <Field label={t("orders.speed")}>
                <SegmentedControl<Speed>
                  ariaLabel={t("orders.speed")}
                  value={speed}
                  onChange={setSpeed}
                  className="grid w-full grid-cols-2 [&>button]:justify-center"
                  options={(["standard", "express"] as const).map((v) => ({ value: v, label: label(t, "speed", v) }))}
                />
              </Field>
              <Field label={t("orders.packageSize")} htmlFor={id("size")}>
                <Select id={id("size")} value={size} onChange={(e) => setSize(e.target.value as PackageSize)} options={SIZES.map((s) => ({ value: s, label: label(t, "size", s) }))} />
              </Field>
              <Field label={t("orders.contents")} htmlFor={id("contents")} error={err("contents")}>
                <Input id={id("contents")} value={contents} onChange={(e) => setContents(e.target.value)} maxLength={80} placeholder={t("orders.newContentsPlaceholder")} invalid={!!err("contents")} />
              </Field>
            </div>
          </DrawerSection>

          {/* Payment, schedule, rider */}
          <DrawerSection title={t("orders.newPaymentTitle")}>
            <div className="flex flex-col gap-4">
              <Field label={t("orders.paymentMethod")} error={err("payment")}>
                <SegmentedControl<PaymentMethod>
                  ariaLabel={t("orders.paymentMethod")}
                  value={method}
                  onChange={setPayment}
                  className={cn("grid w-full [&>button]:justify-center", methods.length === 3 ? "grid-cols-3" : "grid-cols-2")}
                  options={methods.map((m) => {
                    const Icon = PAYMENT_METHOD_ICON[m];
                    return { value: m, label: label(t, "method", m), icon: <Icon aria-hidden /> };
                  })}
                />
              </Field>
              {method === "wallet" && <p className="-mt-2 text-xs text-ink-3">{t("orders.newWalletBalance", { amount: f.money(walletBalance, 2) })}</p>}
              {method === "cash" && <p className="-mt-2 text-xs text-ink-3">{t("orders.newCashNote")}</p>}
              {general?.allowCash === false && <p className="-mt-2 text-xs text-ink-3">{t("orders.newCashOff")}</p>}

              {general?.allowScheduling && (
                <div className="rounded-xl border border-line p-3.5">
                  <Switch checked={scheduleOn} onChange={setScheduleOn} label={t("orders.newSchedule")} description={t("orders.newScheduleHint")} />
                  {scheduleOn && (
                    <Field className="mt-3" label={t("orders.scheduledTime")} htmlFor={id("when")} error={err("schedule")}>
                      <Input
                        id={id("when")}
                        type="datetime-local"
                        icon={<CalendarClock />}
                        value={scheduleAt}
                        min={minSchedule}
                        onChange={(e) => {
                          setScheduleAt(e.target.value);
                          setScheduleTooSoon(false);
                        }}
                        invalid={!!err("schedule")}
                      />
                    </Field>
                  )}
                </div>
              )}

              {!scheduled && (
                <Field label={t("orders.rider")} htmlFor={id("rider")} hint={pickupZoneId ? t("orders.newRiderHint") : t("orders.newRiderPickZone")} optional>
                  <Select
                    id={id("rider")}
                    value={riderId}
                    disabled={!pickupZoneId}
                    onChange={(e) => setRiderId(e.target.value)}
                    options={[
                      { value: "", label: riders.isFetching ? t("common.loading") : t("orders.newRiderAuto") },
                      ...(riders.data ?? []).map((r) => ({ value: r.id, label: `${r.name} · ${label(t, "vehicle", r.vehicle)} · ${f.km(r.distanceKm)}` })),
                    ]}
                  />
                </Field>
              )}
            </div>
          </DrawerSection>

          {/* Fare */}
          <DrawerSection title={t("orders.newFareTitle")}>
            {!quote || !pricing ? (
              <Notice tone="info" icon={Package}>
                {t("orders.newFarePending")}
              </Notice>
            ) : (
              <div className="rounded-xl border border-line bg-subtle/50 p-4" aria-live="polite">
                <dl className="flex flex-col gap-2 text-[13px]">
                  <FareLine term={t("orders.distance")} value={f.km(km ?? 0)} />
                  <FareLine term={t("settings.baseFee")} value={f.money(quote.base, 2)} />
                  <FareLine term={t("settings.previewDistance", { km: f.number(km ?? 0, 1), rate: f.money(pricing.perKm[vehicle], 2) })} value={f.money(quote.distance, 2)} />
                  {quote.minimumApplied && <FareLine term={t("settings.previewMinimum")} value={f.money(pricing.minimumFee, 2)} accent />}
                  {speed === "express" && <FareLine term={t("settings.previewExpress", { x: f.number(pricing.expressMultiplier, 2) })} value={f.signedMoney(quote.expressExtra)} accent />}
                  {quote.shopping > 0 && <FareLine term={t("settings.shoppingFee")} value={f.money(quote.shopping, 2)} />}
                </dl>
                <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-3">
                  <span className="text-sm font-semibold text-ink">{t("common.total")}</span>
                  <span className="tabular text-xl font-semibold tracking-tight text-ink">{f.money(quote.total)}</span>
                </div>
                <p className="mt-1 flex items-baseline justify-between gap-3 text-xs text-ink-3">
                  <span>{t("orders.vatIncludedLabel", { pct: f.percent(VAT_RATE) })}</span>
                  <span className="tabular">{f.money(quote.vat, 2)}</span>
                </p>
                {eta && <p className="mt-3 text-xs text-ink-3">{t("orders.newEta", { from: eta[0], to: eta[1] })}</p>}
                <p className="mt-1 text-xs text-ink-3">{t("orders.newFareNote")}</p>
              </div>
            )}
          </DrawerSection>
          <button type="submit" hidden />
        </form>
      )}
    </Drawer>
  );
}

function StopFields({
  title,
  value,
  onChange,
  zoneOptions,
  idPrefix,
  err,
  fillContact,
  withNotes,
}: {
  title: string;
  value: StopDraft;
  onChange: (v: StopDraft) => void;
  zoneOptions: SelectOption[];
  idPrefix: string;
  err: (key: "Zone" | "Address" | "Contact" | "Phone") => string | undefined;
  fillContact: Pick<StopDraft, "contactName" | "contactPhone"> | null;
  withNotes?: boolean;
}) {
  const { t } = useI18n();
  const set = (patch: Partial<StopDraft>) => onChange({ ...value, ...patch });
  const filled = !!fillContact && fillContact.contactName === value.contactName && fillContact.contactPhone === value.contactPhone;
  return (
    <div role="group" aria-labelledby={`${idPrefix}-title`} className="mt-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 id={`${idPrefix}-title`} className="text-[13px] font-semibold text-ink-2">
          {title}
        </h4>
        {fillContact && (
          <Button variant="ghost" size="xs" icon={filled ? <Check /> : <User />} onClick={() => set(fillContact)} disabled={filled}>
            {t("orders.newUseCustomer")}
          </Button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label={t("common.zone")} htmlFor={`${idPrefix}-zone`} error={err("Zone")}>
          <Select id={`${idPrefix}-zone`} value={value.zoneId} onChange={(e) => set({ zoneId: e.target.value })} options={zoneOptions} aria-invalid={!!err("Zone") || undefined} />
        </Field>
        <Field label={t("common.address")} htmlFor={`${idPrefix}-addr`} error={err("Address")}>
          <Input id={`${idPrefix}-addr`} value={value.address} onChange={(e) => set({ address: e.target.value })} invalid={!!err("Address")} placeholder={t("orders.newAddressPlaceholder")} />
        </Field>
        <Field label={t("orders.newContactName")} htmlFor={`${idPrefix}-cn`} error={err("Contact")}>
          <Input id={`${idPrefix}-cn`} value={value.contactName} onChange={(e) => set({ contactName: e.target.value })} invalid={!!err("Contact")} />
        </Field>
        <Field label={t("orders.newContactPhone")} htmlFor={`${idPrefix}-cp`} error={err("Phone")}>
          <Input
            id={`${idPrefix}-cp`}
            type="tel"
            dir="ltr"
            className="text-start"
            placeholder="+971 50 123 4567"
            value={value.contactPhone}
            onChange={(e) => set({ contactPhone: e.target.value })}
            invalid={!!err("Phone")}
          />
        </Field>
        {withNotes && (
          <Field className="sm:col-span-2" label={t("orders.dropoffNotes")} htmlFor={`${idPrefix}-notes`} optional>
            <Input id={`${idPrefix}-notes`} value={value.notes} onChange={(e) => set({ notes: e.target.value })} maxLength={120} placeholder={t("orders.newNotesPlaceholder")} />
          </Field>
        )}
      </div>
    </div>
  );
}

function FareLine({ term, value, accent }: { term: ReactNode; value: ReactNode; accent?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={cn("min-w-0 text-ink-3", accent && "text-brand-ink")}>{term}</dt>
      <dd className={cn("tabular shrink-0 font-medium text-ink-2", accent && "text-brand-ink")}>{value}</dd>
    </div>
  );
}
