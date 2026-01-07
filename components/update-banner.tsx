import { useUpdates } from "@/hooks/use-updates";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export function UpdateBanner() {
  const {
    status,
    isUpdateAvailable,
    isDownloading,
    isReady,
    downloadUpdate,
    applyUpdate,
    error,
  } = useUpdates();

  const [visible, setVisible] = React.useState(false);
  const slideAnim = React.useRef(new Animated.Value(-100)).current;

  React.useEffect(() => {
    const shouldShow =
      isUpdateAvailable || isDownloading || isReady || status === "error";

    if (shouldShow && !visible) {
      setVisible(true);
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 50,
        friction: 8,
      }).start();
    } else if (!shouldShow && visible) {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start(() => setVisible(false));
    }
  }, [isUpdateAvailable, isDownloading, isReady, status, visible, slideAnim]);

  if (!visible) {
    return null;
  }

  const handleAction = () => {
    if (isUpdateAvailable) {
      downloadUpdate();
    } else if (isReady) {
      applyUpdate();
    }
  };

  const getMessage = () => {
    if (status === "error") {
      return error ?? "خطا در بررسی بروزرسانی";
    }
    if (isDownloading) {
      return "در حال دانلود...";
    }
    if (isReady) {
      return "بروزرسانی آماده است";
    }
    if (isUpdateAvailable) {
      return "نسخه جدید موجود است";
    }
    return "";
  };

  const getButtonText = () => {
    if (isReady) {
      return "نصب و راه‌اندازی مجدد";
    }
    if (isUpdateAvailable) {
      return "دانلود";
    }
    return "";
  };

  const getIcon = () => {
    if (status === "error") {
      return "alert-circle";
    }
    if (isReady) {
      return "checkmark-circle";
    }
    return "cloud-download";
  };

  const getBackgroundColor = () => {
    if (status === "error") {
      return "#DC2626";
    }
    if (isReady) {
      return "#059669";
    }
    return "#2563EB";
  };

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: getBackgroundColor(),
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      <View style={styles.content}>
        <View style={styles.leftSection}>
          <Ionicons name={getIcon()} size={24} color="#fff" />
          <Text style={styles.message}>{getMessage()}</Text>
        </View>

        {isDownloading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          (isUpdateAvailable || isReady) && (
            <TouchableOpacity style={styles.button} onPress={handleAction}>
              <Text style={styles.buttonText}>{getButtonText()}</Text>
            </TouchableOpacity>
          )
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  leftSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  message: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
    marginLeft: 10,
    writingDirection: "rtl",
  },
  button: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 12,
  },
  buttonText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "700",
    writingDirection: "rtl",
  },
});
