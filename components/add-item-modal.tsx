import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DropdownOption, SearchableDropdown } from "./searchabe-dropdown";

export type TimeScale = "hour" | "day";

export type Item = {
  id: string;
  base_price: string;
  count: string;
  time: string;
  time_scale: TimeScale;
  time_scale_price: string;
  total_price: string;
  explain: string;
  name: string;
  scale: string;
};

type AddItemModalProps = {
  item?: Item;
  visible: boolean;
  onClose: () => void;
  onSave: (item: Item) => void;
};

export const formatWithUnderscores = (value: string) => {
  const digitsOnly = value.replace(/\D/g, "");
  return digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, "_");
};

export function AddItemModal({
  item,
  visible,
  onClose,
  onSave,
}: AddItemModalProps) {
  const db = useSQLiteContext();
  const [basePrice, setBasePrice] = useState("");
  const [count, setCount] = useState("");
  const [time, setTime] = useState("");
  const [timeScale, setTimeScale] = useState<TimeScale>("hour");
  const [showTimeScalePicker, setShowTimeScalePicker] = useState(false);
  const [totalPrice, setTotalPrice] = useState("0");
  const [explain, setExplain] = useState("");
  const [timeScalePrice, setTimeScalePrice] = useState("");
  const [name, setName] = useState("");
  const [nameHasError, setNameHasError] = useState(false);
  const [scale, setScale] = useState<string | null>(null);
  const [scaleOptions, setScaleOptions] = useState<DropdownOption<string>[]>(
    []
  );

  const timeScaleOptions: { label: string; value: TimeScale }[] = [
    { label: "Hour", value: "hour" },
    { label: "Day", value: "day" },
  ];

  // Load scales from database
  useEffect(() => {
    const loadScales = async () => {
      try {
        const scales = await db.getAllAsync<{ label: string; value: string }>(
          "SELECT label, value FROM scales"
        );
        setScaleOptions(scales);
      } catch (error) {
        console.error("Failed to load scales:", error);
      }
    };
    loadScales();
  }, [db]);

  useEffect(() => {
    if (item) {
      setName(item.name);
      setCount(String(item.count));
      setBasePrice(item.base_price);
      setTime(String(item.time));
      setTimeScale(item.time_scale);
      setExplain(item.explain);
      setTimeScalePrice(item.time_scale_price);
      setTotalPrice(item.total_price);
      // Set scale value
      const existingScale = scaleOptions.find(
        (opt) => opt.value === item.scale || opt.label === item.scale
      );
      if (existingScale) {
        setScale(existingScale.value);
      } else {
        setScale(null);
      }
    }
  }, [item, scaleOptions]);

  const handleSave = () => {
    const finalScale = scale
      ? scaleOptions.find((opt) => opt.value === scale)?.label ?? ""
      : "";

    const newItem: Item = {
      id: item?.id ?? Date.now().toString(),
      base_price: basePrice,
      count,
      time,
      time_scale: timeScale,
      explain,
      time_scale_price: timeScalePrice,
      total_price: totalPrice,
      name: name,
      scale: finalScale,
    };

    if (name === "") {
      if (Platform.OS === "android") {
        ToastAndroid.show("Please enter item name", ToastAndroid.SHORT);
        setNameHasError(true);
      } else {
        alert("Please enter item name");
        setNameHasError(true);
      }
      return;
    }

    onSave(newItem);
    resetForm();
  };

  const handleCancel = () => {
    resetForm();
    onClose();
  };

  const resetForm = () => {
    setName("");
    setBasePrice("");
    setCount("");
    setTime("");
    setTimeScale("hour");
    setTotalPrice("");
    setExplain("");
    setTimeScalePrice("");
    setNameHasError(false);
    setScale(null);
  };

  const changeBasePrice = (basePrice: string) => {
    setBasePrice(formatWithUnderscores(basePrice));
  };

  const onTimeScalePriceChange = (scalePrice: string) => {
    setTimeScalePrice(formatWithUnderscores(scalePrice));
  };

  const onNameChange = (name: string) => {
    setName(name);
    setNameHasError(false);
  };

  useEffect(() => {
    setTotalPrice(
      String(
        Number(basePrice.replace(/_/g, "")) * Number(count) +
          Number(timeScalePrice.replace(/_/g, "")) * Number(time)
      )
    );
  }, [basePrice, count, timeScalePrice, time]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleCancel}
      statusBarTranslucent={true}
    >
      <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <TouchableOpacity onPress={handleCancel}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.title}>Add Item</Text>
              <TouchableOpacity onPress={handleSave}>
                <Text style={styles.saveText}>Save</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text
                style={[styles.label, nameHasError && styles.nameInputError]}
              >
                Item Name *
              </Text>
              <TextInput
                style={[styles.input, nameHasError && styles.nameInputError]}
                value={name}
                onChangeText={onNameChange}
                placeholder="Enter item name "
                placeholderTextColor="#999"
              />
            </View>
            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Count</Text>
                <TextInput
                  style={styles.input}
                  value={count}
                  onChangeText={setCount}
                  placeholder="Enter count"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.inputGroup, styles.halfWidth]}>
                <Text style={styles.label}>Base Price</Text>
                <TextInput
                  style={styles.input}
                  value={basePrice}
                  onChangeText={(text) => changeBasePrice(text)}
                  placeholder="Enter base price"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                />
              </View>
            </View>

            <SearchableDropdown
              options={scaleOptions}
              value={scale}
              onSelect={(value) => {
                setScale(value);
              }}
              onCustomInput={async (customValue) => {
                const newValue = customValue.toLowerCase().replace(/\s+/g, "_");
                // Check if scale already exists
                const exists = scaleOptions.some(
                  (opt) => opt.label.toLowerCase() === customValue.toLowerCase()
                );
                if (!exists) {
                  try {
                    // Save new scale to database
                    await db.runAsync(
                      "INSERT OR IGNORE INTO scales (label, value) VALUES (?, ?)",
                      customValue,
                      newValue
                    );
                    // Add to local options
                    setScaleOptions((prev) => [
                      ...prev,
                      { label: customValue, value: newValue },
                    ]);
                  } catch (error) {
                    console.error("Failed to save scale:", error);
                  }
                }
                // Select the new value
                setScale(newValue);
              }}
              onClear={() => {
                setScale(null);
              }}
              placeholder="Select Scale"
              searchPlaceholder="Search..."
              label="Scale"
              allowCustom={true}
              customInputLabel="Add new Scale:"
              addButtonLabel="Add"
              clearable={true}
              renderValue={(option) => {
                if (option) {
                  return (
                    <Text
                      style={[
                        styles.dropdownText,
                        { textAlign: "right", writingDirection: "rtl" },
                      ]}
                    >
                      {option.label}
                    </Text>
                  );
                }
                return (
                  <Text style={[styles.dropdownText, { color: "#999" }]}>
                    Select Scale
                  </Text>
                );
              }}
            />

            {/*time fields*/}
            <View style={styles.row}>
              <View style={(styles.inputGroup, styles.halfWidth)}>
                <Text style={styles.label}>Time</Text>

                <View style={styles.combinedField}>
                  <TextInput
                    style={styles.timeInput}
                    value={time}
                    onChangeText={setTime}
                    placeholder="Time"
                    placeholderTextColor="#999"
                    keyboardType="numeric"
                  />

                  <View style={styles.separator} />

                  <TouchableOpacity
                    style={styles.scalePicker}
                    onPress={() => setShowTimeScalePicker(true)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.scaleText}>
                      {timeScaleOptions.find((o) => o.value === timeScale)
                        ?.label ?? "Select"}
                    </Text>
                    <Text style={styles.dropdownArrow}>▼</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <View style={[styles.inputGroup, styles.threeWidth]}>
                <Text style={styles.label}>Time Scale Price</Text>
                <TextInput
                  style={styles.input}
                  value={timeScalePrice}
                  onChangeText={(text) => onTimeScalePriceChange(text)}
                  placeholder="Enter price"
                  placeholderTextColor="#999"
                  keyboardType="numeric"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Explain</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={explain}
                onChangeText={setExplain}
                placeholder="Enter explanation"
                placeholderTextColor="#999"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                Total Price:{" "}
                {"" === totalPrice ? "0" : formatWithUnderscores(totalPrice)}
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Time Scale Picker Modal - Inside main modal */}
        <Modal
          visible={showTimeScalePicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowTimeScalePicker(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setShowTimeScalePicker(false)}
          >
            <View
              style={styles.modalContent}
              onStartShouldSetResponder={() => true}
            >
              <Text style={styles.modalTitle}>Select Time Scale</Text>
              {timeScaleOptions.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.modalOption,
                    timeScale === option.value && styles.modalOptionSelected,
                  ]}
                  onPress={() => {
                    setTimeScale(option.value);
                    setShowTimeScalePicker(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      timeScale === option.value &&
                        styles.modalOptionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 30,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000000",
  },
  cancelText: {
    color: "#666666",
    fontSize: 16,
  },
  saveText: {
    color: "#007AFF",
    fontSize: 16,
    fontWeight: "600",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  threeWidth: {
    width: "50%",
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333333",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#dddddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000000",
    backgroundColor: "#f9f9f9",
  },
  nameInputError: {
    borderColor: "red",
    color: "red",
  },
  textArea: {
    minHeight: 150,
    paddingTop: 12,
  },
  dropdown: {
    borderWidth: 1,
    borderColor: "#dddddd",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f9f9f9",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dropdownText: {
    fontSize: 16,
    color: "#000000",
  },
  dropdownArrow: {
    fontSize: 12,
    color: "#666666",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 20,
    width: "80%",
    maxWidth: 300,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000000",
    marginBottom: 16,
    textAlign: "center",
  },
  modalOption: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  modalOptionSelected: {
    backgroundColor: "#007AFF",
  },
  modalOptionText: {
    fontSize: 16,
    color: "#333333",
    textAlign: "center",
  },
  modalOptionTextSelected: {
    color: "#ffffff",
    fontWeight: "600",
  },

  combinedField: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 10,
    backgroundColor: "#fff",
    overflow: "hidden",
  },

  timeInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: "#000",
  },

  separator: {
    width: 1,
    height: "60%",
    backgroundColor: "#ddd",
  },

  scalePicker: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
  },

  scaleText: {
    fontSize: 16,
    color: "#000",
    marginRight: 8,
  },
});
