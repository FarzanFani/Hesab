import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Keyboard,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export type DropdownOption<T = string> = {
  label: string;
  value: T;
};

type SearchableDropdownProps<T = string> = {
  options: DropdownOption<T>[];
  value: T | null;
  onSelect: (value: T) => void;
  onCustomInput?: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  searchPlaceholder?: string;
  label?: string;
  allowCustom?: boolean;
  customInputLabel?: string;
  addButtonLabel?: string;
  disabled?: boolean;
  hasError?: boolean;
  clearable?: boolean;
  renderOption?: (
    option: DropdownOption<T>,
    isSelected: boolean
  ) => React.ReactNode;
  renderValue?: (
    option: DropdownOption<T> | null,
    customValue?: string
  ) => React.ReactNode;
  keyExtractor?: (option: DropdownOption<T>) => string;
  emptyMessage?: string;
};

export function SearchableDropdown<T = string>({
  options,
  value,
  onSelect,
  onCustomInput,
  onClear,
  placeholder = "Select an option",
  searchPlaceholder = "Search...",
  label,
  allowCustom = true,
  customInputLabel = "Add custom:",
  addButtonLabel = "Add",
  disabled = false,
  hasError = false,
  clearable = true,
  renderOption,
  renderValue,
  keyExtractor,
  emptyMessage = "No options found",
}: SearchableDropdownProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [customValue, setCustomValue] = useState("");
  const searchInputRef = useRef<TextInput>(null);
  const insets = useSafeAreaInsets();

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    if (!searchText.trim()) return options;
    const lowerSearch = searchText.toLowerCase().trim();
    return options.filter((opt) =>
      opt.label.toLowerCase().includes(lowerSearch)
    );
  }, [options, searchText]);

  const showCustomOption = useMemo(() => {
    if (!allowCustom || !searchText.trim()) return false;
    const lowerSearch = searchText.toLowerCase().trim();
    return !options.some((opt) => opt.label.toLowerCase() === lowerSearch);
  }, [allowCustom, options, searchText]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  const handleOpen = useCallback(() => {
    if (disabled) return;
    setIsOpen(true);
    setSearchText("");
    setCustomValue("");
  }, [disabled]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setSearchText("");
    setCustomValue("");
    Keyboard.dismiss();
  }, []);

  const handleSelect = useCallback(
    (option: DropdownOption<T>) => {
      onSelect(option.value);
      setCustomValue("");
      handleClose();
    },
    [onSelect, handleClose]
  );

  const handleCustomSelect = useCallback(() => {
    if (!onCustomInput || !searchText.trim()) return;
    onCustomInput(searchText.trim());
    setCustomValue(searchText.trim());
    handleClose();
  }, [onCustomInput, searchText, handleClose]);

  const handleClear = useCallback(() => {
    if (onClear) {
      onClear();
    }
    setCustomValue("");
  }, [onClear]);

  const hasValue = useMemo(() => {
    return value !== null || customValue !== "";
  }, [value, customValue]);

  const getDisplayValue = useCallback(() => {
    if (renderValue) {
      return renderValue(selectedOption, customValue);
    }
    if (customValue) {
      return <Text style={styles.dropdownText}>{customValue}</Text>;
    }
    if (selectedOption) {
      return <Text style={styles.dropdownText}>{selectedOption.label}</Text>;
    }
    return (
      <Text style={[styles.dropdownText, styles.placeholder]}>
        {placeholder}
      </Text>
    );
  }, [selectedOption, customValue, placeholder, renderValue]);

  const defaultKeyExtractor = useCallback(
    (option: DropdownOption<T>, index: number) => {
      if (keyExtractor) return keyExtractor(option);
      return typeof option.value === "string"
        ? option.value
        : `option-${index}`;
    },
    [keyExtractor]
  );

  const renderItem = useCallback(
    ({ item }: { item: DropdownOption<T> }) => {
      const isSelected = item.value === value;

      if (renderOption) {
        return (
          <TouchableOpacity
            onPress={() => handleSelect(item)}
            activeOpacity={0.7}
          >
            {renderOption(item, isSelected)}
          </TouchableOpacity>
        );
      }

      return (
        <TouchableOpacity
          style={[styles.optionItem, isSelected && styles.optionItemSelected]}
          onPress={() => handleSelect(item)}
          activeOpacity={0.7}
        >
          <Text
            style={[styles.optionText, isSelected && styles.optionTextSelected]}
          >
            {item.label}
          </Text>
          {isSelected && <Text style={styles.checkmark}>✓</Text>}
        </TouchableOpacity>
      );
    },
    [value, handleSelect, renderOption]
  );

  const renderListHeader = useCallback(() => {
    if (!showCustomOption) return null;
    return (
      <TouchableOpacity
        style={styles.customOption}
        onPress={handleCustomSelect}
        activeOpacity={0.7}
      >
        <Text style={styles.customOptionLabel}>{customInputLabel}</Text>
        <Text style={styles.customOptionValue}>"{searchText}"</Text>
      </TouchableOpacity>
    );
  }, [showCustomOption, customInputLabel, searchText, handleCustomSelect]);

  const renderEmptyComponent = useCallback(() => {
    if (showCustomOption) return null;
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>{emptyMessage}</Text>
      </View>
    );
  }, [showCustomOption, emptyMessage]);

  return (
    <View style={styles.container}>
      {label && (
        <Text style={[styles.label, hasError && styles.labelError]}>
          {label}
        </Text>
      )}

      <View
        style={[
          styles.dropdown,
          hasError && styles.dropdownError,
          disabled && styles.dropdownDisabled,
        ]}
      >
        <TouchableOpacity
          style={styles.dropdownTouchable}
          onPress={handleOpen}
          activeOpacity={disabled ? 1 : 0.7}
        >
          {getDisplayValue()}
        </TouchableOpacity>
        {clearable && hasValue && !disabled ? (
          <TouchableOpacity
            onPress={handleClear}
            style={styles.dropdownClearButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Text style={styles.dropdownClearText}>✕</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.dropdownArrow}>▼</Text>
        )}
      </View>

      <Modal
        visible={isOpen}
        animationType="slide"
        onRequestClose={handleClose}
        statusBarTranslucent
      >
        <View
          style={[
            styles.modalContainer,
            {
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>Cancel</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{label || "Select Option"}</Text>
            <View style={styles.headerSpacer} />
          </View>

          <View style={styles.searchContainer}>
            <View style={styles.searchInputWrapper}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                ref={searchInputRef}
                style={styles.searchInput}
                value={searchText}
                onChangeText={setSearchText}
                placeholder={searchPlaceholder}
                placeholderTextColor="#999"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="search"
              />
              {searchText.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchText("")}
                  style={styles.clearButton}
                >
                  <Text style={styles.clearButtonText}>✕</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <FlatList
            data={filteredOptions}
            keyExtractor={defaultKeyExtractor}
            renderItem={renderItem}
            ListHeaderComponent={renderListHeader}
            ListEmptyComponent={renderEmptyComponent}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          />

          {allowCustom && searchText.trim() && (
            <View style={styles.addButtonContainer}>
              <TouchableOpacity
                style={[
                  styles.addButton,
                  !searchText.trim() && styles.addButtonDisabled,
                ]}
                onPress={handleCustomSelect}
                activeOpacity={0.7}
                disabled={!searchText.trim()}
              >
                <Text style={styles.addButtonText}>
                  {addButtonLabel} "{searchText.trim()}"
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333333",
    marginBottom: 8,
  },
  labelError: {
    color: "red",
  },
  dropdown: {
    borderWidth: 1,
    borderColor: "#dddddd",
    borderRadius: 8,
    paddingRight: 12,
    backgroundColor: "#f9f9f9",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dropdownTouchable: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dropdownError: {
    borderColor: "red",
  },
  dropdownDisabled: {
    backgroundColor: "#eeeeee",
    opacity: 0.7,
  },
  dropdownText: {
    fontSize: 16,
    color: "#000000",
  },
  placeholder: {
    color: "#999999",
  },
  dropdownArrow: {
    fontSize: 12,
    color: "#666666",
  },
  dropdownClearButton: {
    padding: 4,
  },
  dropdownClearText: {
    fontSize: 16,
    color: "#999999",
  },
  modalContainer: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eeeeee",
  },
  closeButton: {
    minWidth: 60,
  },
  closeButtonText: {
    color: "#666666",
    fontSize: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000000",
    textAlign: "center",
    flex: 1,
  },
  headerSpacer: {
    minWidth: 60,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eeeeee",
  },
  searchInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Platform.OS === "ios" ? 12 : 10,
    fontSize: 16,
    color: "#000000",
  },
  clearButton: {
    padding: 4,
    marginLeft: 4,
  },
  clearButtonText: {
    fontSize: 16,
    color: "#999999",
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 20,
  },
  optionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginVertical: 2,
  },
  optionItemSelected: {
    backgroundColor: "#007AFF",
  },
  optionText: {
    fontSize: 16,
    color: "#333333",
  },
  optionTextSelected: {
    color: "#ffffff",
    fontWeight: "600",
  },
  checkmark: {
    fontSize: 16,
    color: "#ffffff",
    fontWeight: "bold",
  },
  customOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: "#e8f4fd",
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#007AFF",
    borderStyle: "dashed",
  },
  customOptionLabel: {
    fontSize: 14,
    color: "#007AFF",
    marginRight: 8,
  },
  customOptionValue: {
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "600",
  },
  emptyContainer: {
    paddingVertical: 40,
    alignItems: "center",
  },
  emptyText: {
    fontSize: 16,
    color: "#999999",
  },
  addButtonContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: "#eeeeee",
    backgroundColor: "#ffffff",
  },
  addButton: {
    backgroundColor: "#007AFF",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  addButtonDisabled: {
    backgroundColor: "#cccccc",
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});
