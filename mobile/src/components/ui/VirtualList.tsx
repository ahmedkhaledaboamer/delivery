import { FlatList, type FlatListProps } from "react-native";

/**
 * For lists that grow (orders, notifications, wallet history…): only the rows near the screen are
 * rendered, instead of every row at once like a ScrollView + map. Same scroll feel as <Screen>.
 * Use inside <Screen scroll={false}> and put the screen's top content in ListHeaderComponent.
 */
export function VirtualList<T>({ contentContainerStyle, ...props }: FlatListProps<T>) {
  return (
    <FlatList
      initialNumToRender={10}
      maxToRenderPerBatch={8}
      windowSize={9}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      {...props}
      contentContainerStyle={[{ flexGrow: 1, paddingBottom: 24 }, contentContainerStyle]}
    />
  );
}

/** A grouped list flattened for VirtualList: a label row before each group's items. */
export type GroupedRow<T> = { kind: "label"; key: string; label: string; index: number } | { kind: "item"; key: string; item: T };

export function flattenGroups<T>(groups: { label: string; items: T[] }[], keyOf: (item: T) => string): GroupedRow<T>[] {
  const rows: GroupedRow<T>[] = [];
  groups.forEach((g, index) => {
    rows.push({ kind: "label", key: `label:${g.label}`, label: g.label, index });
    for (const item of g.items) rows.push({ kind: "item", key: keyOf(item), item });
  });
  return rows;
}
