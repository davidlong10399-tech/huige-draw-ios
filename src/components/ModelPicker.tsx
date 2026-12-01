import { Ionicons } from "@expo/vector-icons";
import { useMemo, useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import type { ImageModelOption } from "../lib/api";
import {
  filterModelCatalog,
  MODEL_CATALOG_FILTERS,
  type ModelCatalogCategory,
  type ModelCatalogFilter,
} from "../lib/model-catalog";

export type ModelPickerItem = ImageModelOption & {
  label?: string;
  category?: ModelCatalogCategory;
};

type ModelPickerProps = {
  title: string;
  items: readonly ModelPickerItem[];
  emptyMessage?: string;
  onClose: () => void;
} & (
  | { mode: "single"; selectedId: string; onSelect: (id: string) => void }
  | { mode: "multiple"; selectedIds: readonly string[]; onConfirm: (ids: string[]) => void }
);

export function ModelPicker(props: ModelPickerProps) {
  const { title, items, emptyMessage = "暂无可选模型", onClose } = props;
  const list = useRef<FlatList<ModelPickerItem>>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ModelCatalogFilter>("all");
  const [draft, setDraft] = useState(() => new Set(
    props.mode === "multiple" ? props.selectedIds : [],
  ));
  const visibleItems = useMemo(
    () => filterModelCatalog(items, query, category),
    [items, query, category],
  );

  function updateQuery(nextQuery: string) {
    setQuery(nextQuery);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }

  function updateCategory(nextCategory: ModelCatalogFilter) {
    setCategory(nextCategory);
    list.current?.scrollToOffset({ offset: 0, animated: false });
  }

  function choose(id: string) {
    if (props.mode === "single") {
      props.onSelect(id);
      return;
    }
    setDraft((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} tabIndex={-1} />
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.header}>
            <Text style={styles.title} accessibilityRole="header">{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="关闭模型选择"
              onPress={onClose}
              style={styles.iconButton}
            >
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.searchRow}>
            <Ionicons name="search-outline" color={colors.muted} size={18} />
            <TextInput
              accessibilityLabel="搜索模型"
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={updateQuery}
              placeholder="搜索模型"
              placeholderTextColor={colors.muted}
              returnKeyType="search"
              style={styles.searchInput}
              value={query}
            />
            {!!query && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="清除搜索"
                hitSlop={8}
                onPress={() => updateQuery("")}
              >
                <Ionicons name="close-circle" color={colors.muted} size={18} />
              </Pressable>
            )}
          </View>

          <View style={styles.filters}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.filterRow}
            >
              {MODEL_CATALOG_FILTERS.map(({ id, label }) => (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === id }}
                  onPress={() => updateCategory(id)}
                  style={[styles.filter, category === id && styles.activeFilter]}
                >
                  <Text style={[styles.filterText, category === id && styles.activeFilterText]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          <FlatList
            ref={list}
            style={styles.list}
            data={visibleItems}
            keyExtractor={(item) => item.id}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={(
              <Text style={styles.empty}>
                {items.length === 0 ? emptyMessage : "没有符合条件的模型"}
              </Text>
            )}
            renderItem={({ item }) => {
              const multiple = props.mode === "multiple";
              const selected = props.mode === "single"
                ? props.selectedId === item.id
                : draft.has(item.id);
              const protocol = item.protocol === "gemini" ? "Gemini" : "OpenAI/Grok";

              return (
                <Pressable
                  accessibilityRole={multiple ? "checkbox" : "radio"}
                  accessibilityState={{ checked: selected }}
                  aria-checked={selected}
                  accessibilityLabel={`${item.label || item.id}，${protocol} 协议`}
                  onPress={() => choose(item.id)}
                  style={[styles.item, selected && styles.activeItem]}
                >
                  <Ionicons
                    name={multiple
                      ? (selected ? "checkbox" : "square-outline")
                      : (selected ? "radio-button-on" : "radio-button-off")}
                    size={20}
                    color={selected ? colors.accent : colors.muted}
                  />
                  <View style={styles.itemText}>
                    <Text style={styles.itemTitle}>{item.label || item.id}</Text>
                    {!!item.label && item.label !== item.id && (
                      <Text style={styles.itemCaption}>{item.id}</Text>
                    )}
                    <Text style={styles.itemCaption}>{protocol} 协议</Text>
                  </View>
                </Pressable>
              );
            }}
          />

          {props.mode === "multiple" && (
            <View style={styles.footer}>
              <Text style={styles.count} accessibilityLiveRegion="polite">
                {draft.size ? `已选 ${draft.size} 个` : "请保留至少一个模型"}
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={draft.size === 0}
                onPress={() => props.onConfirm([...draft])}
                style={[styles.confirm, draft.size === 0 && styles.disabled]}
              >
                <Text style={styles.confirmText}>确认选择</Text>
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const colors = {
  surface: "#10172C",
  field: "#080C1C",
  text: "#F6F7FF",
  muted: "rgba(226,232,255,.64)",
  border: "rgba(255,255,255,.14)",
  accent: "#AFA7FF",
  selected: "rgba(142,162,255,.16)",
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(6,9,21,.76)",
    padding: 16,
  },
  sheet: {
    width: "100%",
    maxWidth: 600,
    height: "84%",
    maxHeight: 740,
    minHeight: 0,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: { color: colors.text, fontSize: 19, fontWeight: "800", flexShrink: 1 },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.field,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, minHeight: 42, color: colors.text, fontSize: 14 },
  filters: { marginVertical: 10, flexShrink: 0 },
  filterRow: { gap: 6 },
  filter: {
    minHeight: 36,
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  activeFilter: { backgroundColor: colors.selected, borderColor: colors.accent },
  filterText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  activeFilterText: { color: colors.accent },
  list: { flex: 1 },
  empty: { color: colors.muted, textAlign: "center", paddingVertical: 28 },
  item: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 9,
    paddingVertical: 8,
    marginBottom: 4,
    borderRadius: 10,
  },
  activeItem: { backgroundColor: colors.selected },
  itemText: { flex: 1 },
  itemTitle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  itemCaption: { color: colors.muted, fontSize: 11, marginTop: 3 },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  count: { color: colors.muted, fontSize: 13 },
  confirm: {
    minHeight: 44,
    justifyContent: "center",
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingHorizontal: 19,
  },
  disabled: { opacity: 0.45 },
  confirmText: { color: colors.field, fontSize: 13, fontWeight: "800" },
});
