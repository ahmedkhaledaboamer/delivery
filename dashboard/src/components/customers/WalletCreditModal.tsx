import { useId, useState } from "react";
import { toast } from "sonner";
import { useAddCustomerCredit } from "@/api/hooks";
import type { Customer } from "@/api/types";
import { Button, Field, Input, Modal, Textarea } from "@/components/ui";
import { useI18n } from "@/i18n/context";
import { cn } from "@/lib/cn";
import { useFormat } from "@/lib/format";

/** Most a single goodwill credit can add (the fake API enforces the same limit). */
const MAX_CREDIT = 1000;
const QUICK = [10, 25, 50];

/** Add goodwill credit to a customer's wallet (recorded as a "credit" transaction). */
export function WalletCreditModal({ customer, open, onClose }: { customer: Customer; open: boolean; onClose: () => void }) {
  const { t } = useI18n();
  const f = useFormat();
  const id = useId();
  const credit = useAddCustomerCredit();
  const [amountText, setAmountText] = useState("");
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);

  const amount = Number(amountText.replace(",", "."));
  const amountOk = amountText.trim() !== "" && Number.isFinite(amount) && amount > 0 && amount <= MAX_CREDIT;
  const amountErr = touched && !amountOk ? t("customers.creditErrAmount", { max: f.money(MAX_CREDIT) }) : undefined;
  const reasonErr = touched && reason.trim().length < 3 ? t("customers.creditErrReason") : undefined;

  const close = () => {
    setAmountText("");
    setReason("");
    setTouched(false);
    onClose();
  };
  const submit = () => {
    setTouched(true);
    if (!amountOk || reason.trim().length < 3) return;
    const value = Math.round(amount * 100) / 100;
    credit.mutate(
      { id: customer.id, amount: value, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success(t("customers.toastCredited", { amount: f.money(value, 2), name: customer.name }));
          close();
        },
        onError: (e) => toast.error(e.message || t("customers.toastError")),
      },
    );
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t("customers.creditTitle")}
      description={t("customers.creditBody", { name: customer.name, balance: f.money(customer.walletBalance, 2) })}
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button onClick={submit} loading={credit.isPending}>
            {t("customers.creditConfirm")}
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
        <Field label={t("customers.creditAmount")} htmlFor={`${id}-amount`} error={amountErr}>
          <Input
            id={`${id}-amount`}
            inputMode="decimal"
            dir="ltr"
            className="text-start"
            value={amountText}
            onChange={(e) => setAmountText(e.target.value)}
            invalid={!!amountErr}
            end={<span className="pe-2 text-xs text-ink-3">{t("common.aed")}</span>}
            autoFocus
          />
        </Field>
        <div className="-mt-2 flex flex-wrap gap-2" role="group" aria-label={t("customers.creditQuick")}>
          {QUICK.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setAmountText(String(v))}
              className={cn(
                "tabular rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                amount === v ? "border-brand bg-brand-soft text-brand-ink" : "border-line text-ink-2 hover:bg-subtle",
              )}
            >
              {f.money(v)}
            </button>
          ))}
        </div>
        <Field label={t("customers.creditReason")} htmlFor={`${id}-reason`} error={reasonErr}>
          <Textarea
            id={`${id}-reason`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            invalid={!!reasonErr}
            maxLength={200}
            placeholder={t("customers.creditReasonPlaceholder")}
            className="min-h-20"
          />
        </Field>
        <p className="rounded-xl bg-subtle px-3 py-2.5 text-xs text-ink-2">{t("customers.creditNote")}</p>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
