import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  ActivityIndicator,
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

interface ImportJsonModalProps {
  visible: boolean;
  onClose: () => void;
  onImport: (jsonString: string) => Promise<void>;
}

export function ImportJsonModal({
  visible,
  onClose,
  onImport,
}: ImportJsonModalProps) {
  const [jsonText, setJsonText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImport = async () => {
    if (!jsonText.trim()) {
      setError("لطفاً JSON را وارد کنید");
      return;
    }

    try {
      // Validate JSON
      JSON.parse(jsonText);
    } catch {
      setError("فرمت JSON نامعتبر است");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onImport(jsonText);
      setJsonText("");
      if (Platform.OS === "android") {
        ToastAndroid.show("داده‌ها با موفقیت وارد شدند", ToastAndroid.SHORT);
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در وارد کردن داده‌ها");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setJsonText("");
    setError(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoid}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <View style={styles.header}>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Import JSON</Text>
            <View style={styles.placeholder} />
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.instructionContainer}>
              <Ionicons name="information-circle" size={20} color="#3B82F6" />
              <Text style={styles.instruction}>
                فایل JSON پشتیبان را در کادر زیر قرار دهید
              </Text>
            </View>

            <TextInput
              style={styles.textInput}
              multiline
              placeholder='{"exportedAt": "...", "factors": [...], ...}'
              placeholderTextColor="#94A3B8"
              value={jsonText}
              onChangeText={(text) => {
                setJsonText(text);
                setError(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
            />

            {error && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={18} color="#DC2626" />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.importButton,
                (!jsonText.trim() || loading) && styles.importButtonDisabled,
              ]}
              onPress={handleImport}
              disabled={!jsonText.trim() || loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={20} color="#fff" />
                  <Text style={styles.importButtonText}>وارد کردن داده‌ها</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  keyboardAvoid: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1E293B",
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  instructionContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#EFF6FF",
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  instruction: {
    fontSize: 14,
    color: "#1E40AF",
    flex: 1,
    writingDirection: "rtl",
    textAlign: "right",
  },
  textInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 2,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    padding: 16,
    fontSize: 13,
    fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    textAlignVertical: "top",
    color: "#334155",
    minHeight: 250,
    maxHeight: 400,
  },
  errorContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    padding: 10,
    backgroundColor: "#FEF2F2",
    borderRadius: 8,
  },
  errorText: {
    fontSize: 14,
    color: "#DC2626",
    writingDirection: "rtl",
  },
  importButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#10B981",
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 20,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  importButtonDisabled: {
    backgroundColor: "#94A3B8",
    shadowOpacity: 0,
    elevation: 0,
  },
  importButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    writingDirection: "rtl",
  },
});

