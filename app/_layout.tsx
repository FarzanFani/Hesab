import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { UpdateBanner } from "@/components/update-banner";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { SQLiteProvider, type SQLiteDatabase } from "expo-sqlite";

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);

  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version"
  );
  const version = row?.user_version ?? 0;

  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS factors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        date TEXT NOT NULL,
        total_price REAL NOT NULL,
        persian_price TEXT NOT NULL DEFAULT ''
      );

      CREATE TABLE IF NOT EXISTS factor_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        factor_id INTEGER NOT NULL,
        name TEXT NOT NULL DEFAULT '',
        base_price REAL,
        count INTEGER,
        time INTEGER,
        time_scale TEXT,
        time_scale_price REAL,
        explain TEXT,
        scale TEXT,
        FOREIGN KEY (factor_id) REFERENCES factors(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS scales (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        label TEXT NOT NULL UNIQUE,
        value TEXT NOT NULL UNIQUE
      );

      INSERT OR IGNORE INTO scales (label, value) VALUES 
        ('کیلوگرم', 'kilogram'),
        ('گرم', 'gram'),
        ('سی سی', 'cc'),
        ('لیتر', 'liter');

      PRAGMA user_version = 1;
    `);
  }
}

// Drop all tables and reset database (for testing)
export async function resetDatabase(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA foreign_keys = OFF;
    DROP TABLE IF EXISTS factor_items;
    DROP TABLE IF EXISTS factors;
    DROP TABLE IF EXISTS scales;
    PRAGMA user_version = 0;
    PRAGMA foreign_keys = ON;
  `);
  // Re-run migrations to recreate tables
  await migrate(db);
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <SQLiteProvider databaseName="hesab.db" onInit={migrate}>
      <SafeAreaProvider>
        <ThemeProvider
          value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
        >
          <UpdateBanner />
          <Stack>
            <Stack.Screen
              name="index"
              options={{
                title: "Home",
                headerShown: true,
              }}
            />
            <Stack.Screen
              name="form"
              options={{
                title: "New Factor",
                headerShown: true,
              }}
            />
          </Stack>
          <StatusBar style="auto" />
        </ThemeProvider>
      </SafeAreaProvider>
    </SQLiteProvider>
  );
}
