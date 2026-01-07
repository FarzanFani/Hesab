import { Modal, StyleSheet, TouchableOpacity } from "react-native";
import DatePicker from "react-native-modern-datepicker";

type DatePickerModalProps = {
  visible: boolean;
  onClose: () => void;
  onDateSelect: (date: string) => void;
  selectedDate?: string;
  isGregorian?: boolean;
};

export function DatePickerModal({
  visible,
  onClose,
  onDateSelect,
  selectedDate = "",
  isGregorian = false,
}: DatePickerModalProps) {
  const handleDateChange = (date: string) => {
    onDateSelect(date);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity activeOpacity={1}>
          <DatePicker
            isGregorian={isGregorian}
            mode="calendar"
            onSelectedChange={() => {}}
            onDateChange={handleDateChange}
            selected={selectedDate}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
});

