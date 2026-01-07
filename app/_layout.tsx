import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "react-native-reanimated";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { SQLiteProvider, type SQLiteDatabase } from "expo-sqlite";

async function hasColumn(
  db: SQLiteDatabase,
  table: "factors" | "factor_items",
  column: string
): Promise<boolean> {
  type TableInfoRow = { name: string };
  const rows = await db.getAllAsync<TableInfoRow>(
    `PRAGMA table_info(${table});`
  );
  return rows.some((r) => r.name === column);
}

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);

  const row = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version"
  );
  let version = row?.user_version ?? 0;

  // Fresh installs (or a reset DB) should create the latest schema directly.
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
        timescale TEXT,
        time_scale_price REAL,
        explain TEXT,
        FOREIGN KEY (factor_id) REFERENCES factors(id) ON DELETE CASCADE
      );
    `);

    await db.execAsync(`PRAGMA user_version = 4;`);
    return;
  }

  if (version < 2) {
    if (!(await hasColumn(db, "factor_items", "time_scale_price"))) {
      await db.execAsync(`
        ALTER TABLE factor_items ADD COLUMN time_scale_price REAL;
      `);
    }

    await db.execAsync(`PRAGMA user_version = 2;`);
    version = 2;
  }

  if (version < 3) {
    if (!(await hasColumn(db, "factors", "persian_price"))) {
      await db.execAsync(`
        ALTER TABLE factors ADD COLUMN persian_price TEXT NOT NULL DEFAULT '';
      `);
    }

    await db.execAsync(`PRAGMA user_version = 3;`);
    version = 3;
  }

  if (version < 4) {
    if (!(await hasColumn(db, "factor_items", "name"))) {
      await db.execAsync(`
        ALTER TABLE factor_items ADD COLUMN name TEXT NOT NULL DEFAULT '';
      `);
    }

    await db.execAsync(`PRAGMA user_version = 4;`);
    version = 4;
  }
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <SQLiteProvider databaseName="hesab.db" onInit={migrate}>
      <SafeAreaProvider>
        <ThemeProvider
          value={colorScheme === "dark" ? DarkTheme : DefaultTheme}
        >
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
