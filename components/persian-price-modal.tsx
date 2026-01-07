import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { formatWithUnderscores } from "./add-item-modal";

type PersianPriceModalProps = {
  visible: boolean;
  onClose: () => void;
  onSave: (persianPrice: string) => void;
  totalPrice: number;
  persianPrice: string;
  setPersianPrice: (persianPrice: string) => void;
  loading: boolean;
};

export function PersianPriceModal({
  visible,
  onClose,
  onSave,
  totalPrice,
  persianPrice,
  setPersianPrice,
  loading,
}: PersianPriceModalProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!visible) {
      setPersianPrice("");
      setHasError(false);
    }
  }, [visible]);

  const handleSave = () => {
    if (persianPrice === "") {
      setHasError(true);
      return;
    }
    onSave(persianPrice);
    setHasError(false);
  };

  useEffect(() => {
    if (hasError) {
      if (Platform.OS === "android") {
        ToastAndroid.show("Please enter Persian price", ToastAndroid.SHORT);
      } else {
        alert("Please enter Persian price");
      }
    }
  }, [hasError]);

  const onPersianPriceChange = (text: string) => {
    setPersianPrice(text);
    setHasError(false);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoidingView}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.overlay}>
            <TouchableOpacity
              style={styles.overlayBackground}
              activeOpacity={1}
              onPress={onClose}
            />
            <View style={styles.container}>
              <Text style={styles.title}>Price Details</Text>

              <View style={styles.totalPriceContainer}>
                <Text style={styles.label}>Total Price</Text>
                <Text style={styles.totalPriceValue}>
                  {formatWithUnderscores(String(totalPrice))}
                </Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={[styles.label, hasError && styles.labelError]}>
                  Persian Price
                </Text>
                <TextInput
                  style={[styles.input, hasError && styles.inputError]}
                  value={persianPrice}
                  onChangeText={onPersianPriceChange}
                  placeholder="Enter Total Price in Persian"
                  placeholderTextColor="#999"
                  multiline
                  numberOfLines={2}
                />
              </View>

              <View style={styles.buttons}>
                <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSave}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.saveButtonText}>Save</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  keyboardAvoidingView: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  overlayBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  container: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 24,
    width: "85%",
    maxWidth: 400,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#000000",
    textAlign: "center",
    marginBottom: 24,
  },
  totalPriceContainer: {
    backgroundColor: "#f5f5f5",
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    alignItems: "center",
  },
  totalPriceValue: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#007AFF",
    marginTop: 4,
  },
  inputGroup: {
    marginBottom: 24,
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
  inputError: {
    borderColor: "red",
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
    minHeight: 60,
    textAlignVertical: "top",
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
  saveButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    backgroundColor: "#007AFF",
    alignItems: "center",
  },
  saveButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "600",
  },
});
