import { formatWithUnderscores } from "@/components/add-item-modal";
import { DeleteModal } from "@/components/delete-modal";
import { exportFactorPdf } from "@/utils/exportPDF";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SQLiteDatabase, useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { resetDatabase } from "./_layout";
import { Factor } from "./form";

export async function getFactors(db: SQLiteDatabase): Promise<Factor[]> {
  return db.getAllAsync<Factor>(
    "SELECT id, name, date, total_price, persian_price FROM factors ORDER BY id DESC"
  );
}

const formatDate = (text: string) => {
  // Remove everything except digits
  const digits = text.replace(/\D/g, "").slice(0, 8);

  let formatted = digits;

  if (digits.length > 4) {
    formatted = `${digits.slice(0, 4)}/${digits.slice(4)}`;
  }
  if (digits.length > 6) {
    formatted = `${digits.slice(0, 4)}/${digits.slice(4, 6)}/${digits.slice(
      6
    )}`;
  }

  return formatted;
};

export default function HomeScreen() {
  const router = useRouter();

  const db = useSQLiteContext();
  const [factors, setFactors] = useState<Factor[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedFactorId, setSelectedFactorId] = useState<number | null>(null);

  const loadFactors = useCallback((): (() => void) => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      const rows = await getFactors(db);

      if (!cancelled) {
        setFactors(rows);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [db]);

  const onDeleteIconPress = (id: number) => {
    setShowDeleteModal(true);
    setSelectedFactorId(id);
  };

  const onDelete = async () => {
    if (selectedFactorId === null) return;

    const ok = await db.runAsync(
      "DELETE FROM factors WHERE id = ?",
      selectedFactorId
    );

    setSelectedFactorId(null);
    setShowDeleteModal(false);

    if (ok) {
      loadFactors();
    }
  };

  const handleResetDatabase = () => {
    Alert.alert(
      "Reset Database",
      "Are you sure you want to delete all data? This cannot be undone!",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset",
          style: "destructive",
          onPress: async () => {
            try {
              await resetDatabase(db);
              loadFactors();
              if (Platform.OS === "android") {
                ToastAndroid.show(
                  "Database reset successfully",
                  ToastAndroid.SHORT
                );
              }
            } catch (error) {
              console.error("Failed to reset database:", error);
              if (Platform.OS === "android") {
                ToastAndroid.show(
                  "Failed to reset database",
                  ToastAndroid.SHORT
                );
              }
            }
          },
        },
      ]
    );
  };

  useFocusEffect(loadFactors);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {loading && <Text style={styles.text}>Loading...</Text>}

        {!loading && factors.length === 0 && (
          <Text style={styles.text}>No records yet</Text>
        )}

        {!loading && (
          <FlatList
            style={styles.flatList}
            data={factors}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <View style={styles.row}>
                <View style={styles.rowTitleContainer}>
                  <Text style={styles.rowTitle}>{item.name}</Text>
                  <View style={styles.rowTitleIcons}>
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color="red"
                      onPress={() => onDeleteIconPress(item.id)}
                    />
                    <Ionicons
                      name="create-outline"
                      size={20}
                      color="black"
                      onPress={() =>
                        router.push({
                          pathname: "/form",
                          params: { id: item.id },
                        })
                      }
                    />
                  </View>
                </View>
                <Text style={styles.rowSub}>{formatDate(item.date)}</Text>

                <View style={styles.rowPriceContainer}>
                  <Text style={styles.rowPrice}>
                    Total Price:{" "}
                    {formatWithUnderscores(String(item.total_price))}
                  </Text>
                </View>
                <View style={styles.persianRowPriceContainer}>
                  <Text style={styles.persianRowPrice}>
                    {item.persian_price}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => exportFactorPdf(item, db)}>
                  <View style={styles.downLoadContainer}>
                    <Text style={styles.downloadButtonColor}>Export PDF</Text>
                    <Ionicons
                      name="download-outline"
                      size={20}
                      color="#007AFF"
                    />
                  </View>
                </TouchableOpacity>
              </View>
            )}
          />
        )}
      </SafeAreaView>

      <TouchableOpacity style={styles.fab} onPress={() => router.push("/form")}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      {/* <TouchableOpacity
        style={styles.resetButton}
        onPress={handleResetDatabase}
      >
        <Ionicons name="trash-bin-outline" size={20} color="#fff" />
        <Text style={styles.resetButtonText}>Reset DB</Text>
      </TouchableOpacity> */}

      <DeleteModal
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onDelete={onDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  safeArea: {
    flex: 1,
    alignItems: "stretch",
    justifyContent: "center",
    padding: 20,
  },
  flatList: {
    width: "100%",
  },
  row: {
    padding: 14,
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 12,
    width: "100%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  downLoadContainer: {
    flexDirection: "row",
    gap: 4,
    justifyContent: "flex-end",
    alignItems: "flex-end",
    marginTop: 16,
  },
  persianRowPriceContainer: {
    flexDirection: "row",
    gap: 4,
    justifyContent: "flex-end",
    alignItems: "flex-end",
  },
  downloadButtonColor: {
    color: "#007AFF",
  },
  rowTitle: { fontSize: 16, fontWeight: "600" },
  rowTitleIcons: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 24,
  },
  rowTitleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowSub: { fontSize: 14, color: "#6B7280", marginTop: 10 },
  rowPriceContainer: {
    alignItems: "flex-start",
  },
  rowPrice: {
    fontSize: 16,
    fontWeight: "700",
    marginTop: 8,
    color: "#000",
  },
  persianRowPrice: {
    fontSize: 16,
    fontWeight: "400",
    marginTop: 2,
    color: "#000",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#000000",
    marginBottom: 10,
  },
  text: {
    fontSize: 16,
    color: "#333333",
  },
  fab: {
    position: "absolute",
    bottom: 50,
    right: 30,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#007AFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  fabText: {
    fontSize: 28,
    color: "#ffffff",
    fontWeight: "bold",
    marginBottom: 3,
  },
  resetButton: {
    position: "absolute",
    bottom: 50,
    left: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 28,
    backgroundColor: "#FF3B30",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  resetButtonText: {
    fontSize: 14,
    color: "#ffffff",
    fontWeight: "600",
  },
});
