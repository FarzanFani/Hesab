import * as Updates from "expo-updates";
import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

export type UpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "ready"
  | "error"
  | "up-to-date";

export interface UseUpdatesResult {
  status: UpdateStatus;
  progress: number;
  error: string | null;
  checkForUpdate: () => Promise<void>;
  downloadUpdate: () => Promise<void>;
  applyUpdate: () => Promise<void>;
  isUpdateAvailable: boolean;
  isDownloading: boolean;
  isReady: boolean;
}

export function useUpdates(): UseUpdatesResult {
  const [status, setStatus] = useState<UpdateStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const checkForUpdate = useCallback(async () => {
    // Updates are not available in development or web
    if (__DEV__ || Platform.OS === "web") {
      setStatus("up-to-date");
      return;
    }

    try {
      setStatus("checking");
      setError(null);

      const update = await Updates.checkForUpdateAsync();

      if (update.isAvailable) {
        setStatus("available");
      } else {
        setStatus("up-to-date");
      }
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Failed to check for updates");
    }
  }, []);

  const downloadUpdate = useCallback(async () => {
    if (__DEV__ || Platform.OS === "web") {
      return;
    }

    try {
      setStatus("downloading");
      setProgress(0);
      setError(null);

      const result = await Updates.fetchUpdateAsync();

      if (result.isNew) {
        setStatus("ready");
        setProgress(100);
      } else {
        setStatus("up-to-date");
      }
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Failed to download update");
    }
  }, []);

  const applyUpdate = useCallback(async () => {
    if (__DEV__ || Platform.OS === "web") {
      return;
    }

    try {
      await Updates.reloadAsync();
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Failed to apply update");
    }
  }, []);

  // Check for updates on mount
  useEffect(() => {
    checkForUpdate();
  }, [checkForUpdate]);

  return {
    status,
    progress,
    error,
    checkForUpdate,
    downloadUpdate,
    applyUpdate,
    isUpdateAvailable: status === "available",
    isDownloading: status === "downloading",
    isReady: status === "ready",
  };
}
