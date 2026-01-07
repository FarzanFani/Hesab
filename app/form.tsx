import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
  AddItemModal,
  formatWithUnderscores,
  Item,
} from "@/components/add-item-modal";
import { DatePickerModal } from "@/components/date-picker-modal";
import { PersianPriceModal } from "@/components/persian-price-modal";
import { SQLiteDatabase, useSQLiteContext } from "expo-sqlite";

export type Factor = {
  id: number;
  name: string;
  date: string;
  total_price: number;
  persian_price: string;
  items: Item[];
};

type savedFactor = Omit<Factor, "id">;

const updateFactorWithItems = async (
  factor: Factor,
  db: SQLiteDatabase
): Promise<boolean> => {
  try {
    await db.withExclusiveTransactionAsync(async (tx) => {
      // Update factor
      await tx.runAsync(
        "UPDATE factors SET name = ?, date = ?, total_price = ?, persian_price = ? WHERE id = ?",
        factor.name,
        factor.date,
        factor.total_price,
        factor.persian_price,
        factor.id
      );

      await tx.runAsync(
        "DELETE FROM factor_items WHERE factor_id = ?",
        factor.id
      );

      for (const item of factor.items) {
        await tx.runAsync(
          `INSERT INTO factor_items
           (factor_id, name, base_price, count, time, timescale, time_scale_price, explain)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          factor.id,
          item.name,
          item.base_price,
          item.count,
          item.time,
          item.time_scale,
          item.time_scale_price,
          item.explain
        );
      }
    });
    return true;
  } catch (error) {
    console.error("Failed to update factor with items:", error);
    return false;
  }
};

const saveToDatabase = async (
  factor: savedFactor,
  db: SQLiteDatabase
): Promise<boolean> => {
  try {
    await db.withExclusiveTransactionAsync(async (tx) => {
      const res = await tx.runAsync(
        "INSERT INTO factors (name, date, total_price, persian_price) VALUES (?, ?, ?, ?)",
        factor.name,
        factor.date,
        factor.total_price,
        factor.persian_price
      );

      const factorId = Number(res.lastInsertRowId);

      for (const item of factor.items) {
        await tx.runAsync(
          `INSERT INTO factor_items
           (factor_id, name, base_price, count, time, timescale, time_scale_price, explain)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          factorId,
          item.name,
          item.base_price,
          item.count,
          item.time,
          item.time_scale,
          item.time_scale_price,
          item.explain
        );
      }
    });
    return true;
  } catch (error) {
    console.error("Failed to save to database:", error);
    return false;
  }
};

const calculateTotalPrice = (items: Item[]) => {
  return items.reduce((acc, item) => acc + Number(item.total_price), 0);
};

export default function FormPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);
  const [showPersianPriceModal, setShowPersianPriceModal] = useState(false);
  const [persianPrice, setPersianPrice] = useState("");
  const [nameHasError, setNameHasError] = useState(false);
  const [dateHasError, setDateHasError] = useState(false);
  const [loading, setLoading] = useState(false);
  const opacity = useRef(new Animated.Value(1)).current;
  const [editingItem, setEditingItem] = useState<Item | undefined>();

  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();

  const { id } = useLocalSearchParams();
  const factorId = id ? Number(Array.isArray(id) ? id[0] : id) : null;

  useEffect(() => {
    const getFactor = async () => {
      if (!factorId) return;

      try {
        const factor = await db.getFirstAsync<Factor>(
          `SELECT * FROM factors WHERE id = ?`,
          factorId
        );

        if (factor) {
          setName(factor.name);
          setDate(factor.date);
          setTotalPrice(factor.total_price);

          type DbItem = Omit<Item, "time_scale"> & {
            timescale: Item["time_scale"];
          };
          const factorItems = await db.getAllAsync<DbItem>(
            `SELECT * FROM factor_items WHERE factor_id = ?`,
            factorId
          );

          const itemsWithTotalPrice = factorItems.map((item) => ({
            ...item,
            time_scale: item.timescale,
            total_price: String(
              Number((item.base_price || "0").replace(/_/g, "")) *
                Number(item.count || "0") +
                Number((item.time_scale_price || "0").replace(/_/g, "")) *
                  Number(item.time || "0")
            ),
          }));
          setItems(itemsWithTotalPrice);
        }
      } catch (error) {
        console.error("Failed to get factor:", error);
      }
    };

    if (factorId) {
      getFactor();
    }
  }, [factorId, db]);

  const blink = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 4 }
    ).start();
  };

  const handleSubmit = () => {
    if (name === "") {
      setNameHasError(true);
      if (Platform.OS === "android") {
        ToastAndroid.show("Please enter name", ToastAndroid.SHORT);
      } else {
        alert("Please enter name");
      }
      return;
    }
    if (date === "") {
      setDateHasError(true);
      if (Platform.OS === "android") {
        ToastAndroid.show("Please select date", ToastAndroid.SHORT);
      } else {
        alert("Please select date");
      }
      return;
    }
    if (items.length === 0) {
      blink();
      if (Platform.OS === "android") {
        ToastAndroid.show("Please add at least one item", ToastAndroid.SHORT);
      } else {
        alert("Please add at least one item");
      }
      return;
    }
    setShowPersianPriceModal(true);
  };

  const onNameChange = (name: string) => {
    setName(name);
    setNameHasError(false);
  };
  const onDateChange = (date: string) => {
    setDate(date);
    setDateHasError(false);
  };

  const handleSaveForm = async (persianPrice: string) => {
    setLoading(true);

    let saved: boolean;

    if (factorId) {
      saved = await updateFactorWithItems(
        {
          id: factorId,
          name,
          date,
          total_price: totalPrice,
          persian_price: persianPrice,
          items,
        },
        db
      );
    } else {
      saved = await saveToDatabase(
        {
          name,
          date,
          total_price: totalPrice,
          items,
          persian_price: persianPrice,
        },
        db
      );
    }

    if (saved) {
      router.back();
      setShowPersianPriceModal(false);
      resetForm();
    } else {
      if (Platform.OS === "android") {
        ToastAndroid.show("Failed to save", ToastAndroid.SHORT);
      } else {
        alert("Failed to save");
      }
    }
    setLoading(false);
  };

  const handleAddItem = (item: Item) => {
    setItems((prevItems) => {
      const itemExists = prevItems.some((i) => i.id === item.id);
      let updatedItems: Item[];
      if (itemExists) {
        updatedItems = prevItems.map((i) => (i.id === item.id ? item : i));
      } else {
        updatedItems = [...prevItems, item];
      }
      setTotalPrice(calculateTotalPrice(updatedItems));
      return updatedItems;
    });

    setEditingItem(undefined);
    setShowAddItemModal(false);
  };

  const resetForm = () => {
    setName("");
    setDate("");
    setItems([]);
    setTotalPrice(0);
    setNameHasError(false);
    setDateHasError(false);
    setPersianPrice("");
  };

  const onCancel = () => {
    resetForm();
    router.back();
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={["top"]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text
                  style={[styles.label, nameHasError && styles.nameInputError]}
                >
                  Name
                </Text>
                <TextInput
                  style={[styles.input, nameHasError && styles.nameInputError]}
                  value={name}
                  onChangeText={onNameChange}
                  placeholder="Enter name"
                  placeholderTextColor="#999"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text
                  style={[styles.label, dateHasError && styles.dateInputError]}
                >
                  Date
                </Text>
                <TouchableOpacity
                  style={[
                    styles.dropdown,
                    dateHasError && styles.dateInputError,
                  ]}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Text
                    style={[
                      styles.dropdownText,
                      date === "" && { color: "#999" },
                    ]}
                  >
                    {date === "" ? "Select Date" : date}
                  </Text>
                  <Text style={styles.dropdownArrow}>📅</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Total Price</Text>
                <Text style={styles.dropdownText}>
                  {formatWithUnderscores(totalPrice.toString())}
                </Text>
              </View>

              <Animated.View style={{ opacity }}>
                <TouchableOpacity
                  style={styles.addItemButton}
                  onPress={() => setShowAddItemModal(true)}
                >
                  <Text style={styles.addItemButtonText}>Add Item +</Text>
                </TouchableOpacity>
              </Animated.View>

              {items.length > 0 && (
                <View style={styles.itemsList}>
                  <Text style={styles.itemsTitle}>Items ({items.length})</Text>
                  {items.map((item, index) => (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => {
                        setEditingItem(item);
                        setShowAddItemModal(true);
                      }}
                    >
                      <View style={styles.itemCard}>
                        <View style={styles.itemHeader}>
                          <Text style={styles.itemIndex}>#{index + 1}</Text>
                          <Text style={styles.itemPrice}>
                            {formatWithUnderscores(item.total_price)}
                          </Text>
                        </View>

                        {item.count && item.base_price && (
                          <View style={styles.itemDetailsContainer}>
                            <Text style={styles.itemDetails}>{item.name}</Text>
                            <Text>|</Text>
                            <Text style={styles.itemDetails}>
                              {item.count}x {item.base_price}
                            </Text>
                          </View>
                        )}
                        {item.time && item.time_scale_price && (
                          <View style={styles.itemDetailsContainer}>
                            <Text style={styles.itemDetails}>{item.name}</Text>
                            <Text>|</Text>
                            <Text style={styles.itemDetails}>
                              {item.time} {item.time_scale}
                            </Text>
                          </View>
                        )}
                        {item.explain ? (
                          <Text style={styles.itemExplain} numberOfLines={1}>
                            {item.explain}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          <View
            style={[
              styles.buttonsContainer,
              { paddingBottom: Math.max(insets.bottom, 16) },
            ]}
          >
            <View style={styles.buttons}>
              <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmit}
              >
                <Text style={styles.submitButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>

      <DatePickerModal
        visible={showDatePicker}
        onClose={() => setShowDatePicker(false)}
        onDateSelect={onDateChange}
        selectedDate={date}
      />

      <AddItemModal
        visible={showAddItemModal}
        onClose={() => {
          setShowAddItemModal(false);
          setEditingItem(undefined);
        }}
        onSave={handleAddItem}
        item={editingItem ?? undefined}
      />

      <PersianPriceModal
        visible={showPersianPriceModal}
        onClose={() => setShowPersianPriceModal(false)}
        onSave={handleSaveForm}
        totalPrice={totalPrice}
        persianPrice={persianPrice}
        setPersianPrice={setPersianPrice}
        loading={loading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  safeArea: {
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#000000",
    marginBottom: 30,
  },
  form: {
    flex: 1,
  },
  itemDetailsContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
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
  nameInputError: {
    borderColor: "red",
    color: "red",
  },
  dateInputError: {
    borderColor: "red",
    color: "red",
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
  itemsList: {
    marginBottom: 10,
  },
  itemsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#333333",
    marginBottom: 12,
  },
  itemCard: {
    backgroundColor: "#f5f5f5",
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  itemIndex: {
    fontSize: 14,
    fontWeight: "600",
    color: "#007AFF",
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#000000",
  },
  itemDetails: {
    fontSize: 14,
    color: "#666666",
  },
  itemExplain: {
    fontSize: 12,
    color: "#999999",
    marginTop: 4,
  },
  addItemButton: {
    borderWidth: 2,
    borderColor: "#007AFF",
    borderStyle: "dashed",
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 16,
  },
  addItemButtonText: {
    color: "#007AFF",
    fontSize: 16,
    fontWeight: "600",
  },
  buttonsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#ffffff",
    borderTopWidth: 1,
    borderTopColor: "#eeeeee",
  },
  buttons: {
    flexDirection: "row",
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#dddddd",
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#666666",
    fontSize: 16,
    fontWeight: "600",
  },
  submitButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#007AFF",
    alignItems: "center",
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
  dateModalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  dateModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  datePickerContainer: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: "hidden",
  },
  datePickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eeeeee",
  },
  datePickerTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
  },
  datePickerCancel: {
    color: "#666666",
    fontSize: 16,
  },
  datePickerDone: {
    color: "#007AFF",
    fontSize: 16,
    fontWeight: "600",
  },
  datePicker: {
    height: 220,
    backgroundColor: "#ffffff",
  },
});
