import { formatWithUnderscores } from "@/components/add-item-modal";
import { DeleteModal } from "@/components/delete-modal";
import { ImportJsonModal } from "@/components/import-json-modal";
import { exportFactorPdf } from "@/utils/exportPDF";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import { useFocusEffect, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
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
  const [showImportModal, setShowImportModal] = useState(false);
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

  const handleExportJSON = async () => {
    try {
      // Fetch all factors
      const allFactors = await db.getAllAsync<Factor>(
        "SELECT id, name, date, total_price, persian_price FROM factors ORDER BY id DESC"
      );

      // Fetch all factor items
      const allFactorItems = await db.getAllAsync(
        "SELECT * FROM factor_items ORDER BY factor_id"
      );

      // Fetch all scales
      const allScales = await db.getAllAsync<{
        id: number;
        label: string;
        value: string;
      }>("SELECT * FROM scales");

      // Create export data structure
      const exportData = {
        exportedAt: new Date().toISOString(),
        version: "1.0",
        factors: allFactors,
        factorItems: allFactorItems,
        scales: allScales,
      };

      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const fileName = `hesab-backup-${timestamp}.json`;
      const filePath = `${FileSystem.cacheDirectory}${fileName}`;

      // Write JSON file
      await FileSystem.writeAsStringAsync(
        filePath,
        JSON.stringify(exportData, null, 2),
        { encoding: FileSystem.EncodingType.UTF8 }
      );

      // Share the file
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(filePath, {
          mimeType: "application/json",
          dialogTitle: "Export Database Backup",
        });
      } else {
        Alert.alert("Error", "Sharing is not available on this device");
      }

      if (Platform.OS === "android") {
        ToastAndroid.show("JSON exported successfully", ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error("Failed to export JSON:", error);
      Alert.alert("Error", "Failed to export database");
    }
  };

  const handleImportJSON = async (jsonString: string) => {
    const data = JSON.parse(jsonString);

    // Validate structure
    if (!data.factors || !Array.isArray(data.factors)) {
      throw new Error("Invalid JSON structure: missing factors array");
    }

    // Import factors
    for (const factor of data.factors) {
      const result = await db.runAsync(
        `INSERT INTO factors (name, date, total_price, persian_price) VALUES (?, ?, ?, ?)`,
        [
          factor.name,
          factor.date,
          factor.total_price,
          factor.persian_price || "",
        ]
      );

      const newFactorId = result.lastInsertRowId;

      // Find and import related factor items
      if (data.factorItems && Array.isArray(data.factorItems)) {
        const relatedItems = data.factorItems.filter(
          (item: { factor_id: number }) => item.factor_id === factor.id
        );

        for (const item of relatedItems) {
          await db.runAsync(
            `INSERT INTO factor_items (factor_id, name, base_price, count, time, time_scale, time_scale_price, explain, scale)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              newFactorId,
              item.name || "",
              item.base_price,
              item.count,
              item.time,
              item.time_scale,
              item.time_scale_price,
              item.explain || "",
              item.scale || "",
            ]
          );
        }
      }
    }

    // Import scales if present (ignore duplicates)
    if (data.scales && Array.isArray(data.scales)) {
      for (const scale of data.scales) {
        try {
          await db.runAsync(
            `INSERT OR IGNORE INTO scales (label, value) VALUES (?, ?)`,
            [scale.label, scale.value]
          );
        } catch {
          // Ignore duplicate scale errors
        }
      }
    }

    // Reload factors
    loadFactors();
  };

  useFocusEffect(loadFactors);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {loading && <Text style={styles.text}>Loading...</Text>}

        {!loading && factors.length === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="receipt-outline" size={64} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitle}>هنوز فاکتوری ثبت نشده</Text>
            <Text style={styles.emptySubtitle}>
              برای شروع، اولین فاکتور خود را ایجاد کنید
            </Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push("/form")}
            >
              <Ionicons name="add-circle-outline" size={20} color="#fff" />
              <Text style={styles.emptyButtonText}>فاکتور جدید</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.emptyImportButton}
              onPress={() => setShowImportModal(true)}
            >
              <Ionicons name="cloud-upload-outline" size={20} color="#10B981" />
              <Text style={styles.emptyImportButtonText}>بازیابی از JSON</Text>
            </TouchableOpacity>
          </View>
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

      {factors.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push("/form")}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      )}

      {factors.length > 0 && (
        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExportJSON}
        >
          <Ionicons name="download-outline" size={20} color="#fff" />
          <Text style={styles.exportButtonText}>Export JSON</Text>
        </TouchableOpacity>
      )}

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

      <ImportJsonModal
        visible={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImport={handleImportJSON}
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
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderStyle: "dashed",
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
    marginBottom: 8,
    textAlign: "center",
    writingDirection: "rtl",
  },
  emptySubtitle: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 32,
    writingDirection: "rtl",
  },
  emptyButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#007AFF",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#007AFF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    writingDirection: "rtl",
  },
  emptyImportButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 2,
    borderColor: "#10B981",
  },
  emptyImportButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#10B981",
    writingDirection: "rtl",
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
  exportButton: {
    position: "absolute",
    bottom: 50,
    left: 30,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 28,
    backgroundColor: "#10B981",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  exportButtonText: {
    fontSize: 14,
    color: "#ffffff",
    fontWeight: "600",
  },
});
