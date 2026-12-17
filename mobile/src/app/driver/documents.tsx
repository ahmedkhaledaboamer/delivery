import { useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { router } from "expo-router";
import { Button, Header, InfoBanner, PageTitle, Screen } from "@/components/ui";
import {
  DocumentsForm,
  DocumentsStatusChip,
  documentsFromDraft,
  draftFromDocuments,
  emptyDocumentsDraft,
  useDriverState,
  type DocumentsDraft,
} from "@/components/driver";
import { useDriverDocuments, useSubmitDocuments } from "@/api/driver";
import type { DriverDocuments } from "@/api/types";
import { useAppSelector } from "@/store";
import { colors } from "@/constants/theme";
import { useT } from "@/i18n";

/** Rider documents: send new or renewed licence, Emirates ID and Mulkiya for review. */
export default function DriverDocumentsScreen() {
  const phone = useAppSelector((s) => s.auth.user?.phone);
  const docs = useDriverDocuments(phone);

  if (!phone || !docs.isSuccess) {
    return (
      <Screen background="white">
        <Header />
        <View className="items-center py-10">
          <ActivityIndicator color={colors.brand} />
        </View>
      </Screen>
    );
  }
  // The form starts from what's on file (it keeps the rider's edits while the status refreshes).
  return <DocumentsEditor phone={phone} onFile={docs.data} />;
}

function DocumentsEditor({ phone, onFile }: { phone: string; onFile: DriverDocuments | null }) {
  const t = useT();
  const { activeOrderId } = useDriverState();
  const submit = useSubmitDocuments();
  const [draft, setDraft] = useState<DocumentsDraft>(() => (onFile ? draftFromDocuments(onFile) : emptyDocumentsDraft));

  const input = documentsFromDraft(draft);
  const pending = onFile?.status === "pending";
  const busy = !!activeOrderId;

  const onSubmit = () => {
    if (!input) return;
    submit.mutate(
      { phone, documents: input },
      {
        onSuccess: () => {
          Alert.alert(t("driver.docSubmittedTitle"), t("driver.docSubmittedBody"));
          if (router.canGoBack()) router.back();
          else router.replace("/driver");
        },
        onError: () => Alert.alert(t("driver.docSubmitFailed"), t("common.somethingWrong")),
      },
    );
  };

  return (
    <Screen
      background="white"
      footer={
        <Button
          title={t("driver.docSubmit")}
          icon="cloud-upload-outline"
          disabled={!input || busy || pending}
          loading={submit.isPending}
          onPress={onSubmit}
        />
      }
    >
      <Header right={onFile ? <DocumentsStatusChip status={onFile.status} /> : undefined} />
      <PageTitle title={t("driver.documentsTitle")} subtitle={t("driver.documentsSub")} />
      <View className="px-5 pt-5">
        {busy && (
          <InfoBanner className="mb-4" icon="alert-circle-outline">
            {t("driver.docBusy")}
          </InfoBanner>
        )}
        {pending && (
          <InfoBanner className="mb-4" icon="hourglass-outline">
            {t("driver.docBannerPendingBody")}
          </InfoBanner>
        )}
        {onFile?.status === "approved" && <InfoBanner className="mb-4">{t("driver.docResubmitNote")}</InfoBanner>}
        <DocumentsForm value={draft} onChange={setDraft} />
      </View>
    </Screen>
  );
}
