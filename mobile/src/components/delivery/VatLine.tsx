import { View } from "react-native";
import { Text } from "@/components/ui";
import { formatAEDExact } from "@/lib/format";
import { TRN, vatIncluded } from "@/lib/pricing";
import { useT } from "@/i18n";

/** "Includes VAT (5%): AED 1.10" (+ the TRN line once the company has one). Prices are VAT-inclusive. */
export function VatLine({ total, className = "" }: { total: number; className?: string }) {
  const t = useT();
  return (
    <View className={className}>
      <Text className="text-[11px] text-muted">{t("payment.vatIncluded", { amount: formatAEDExact(vatIncluded(total)) })}</Text>
      {!!TRN && (
        <Text className="text-[11px] text-muted">
          {t("payment.trn")} <Text className="text-[11px] text-muted">{`⁦${TRN}⁩`}</Text>
        </Text>
      )}
    </View>
  );
}
