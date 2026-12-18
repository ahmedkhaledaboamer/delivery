import { useEffect } from "react";
import { useMatches } from "react-router";
import { useI18n } from "@/i18n/context";

/** Route `handle` (see src/router.tsx): `titleKey` is the translation key of the page's tab title. */
export type RouteHandle = { titleKey?: string };

/** Sets the browser tab title from the deepest matched route's `handle.titleKey`, in the current language. */
export function useDocumentTitle() {
  const { t } = useI18n();
  const titleKey = useMatches()
    .map((m) => (m.handle as RouteHandle | undefined)?.titleKey)
    .findLast(Boolean);

  useEffect(() => {
    const app = `${t("common.appName")} · ${t("common.adminConsole")}`;
    document.title = titleKey ? `${t(titleKey)} · ${app}` : app;
  }, [titleKey, t]);
}
