import { requireOptionalNativeModule } from 'expo';

// Older development builds can browse without SQLite. They keep auth in memory.
export const sessionPersistenceAvailable = !!requireOptionalNativeModule('ExpoSQLite');
if (sessionPersistenceAvailable) {
  // Load synchronously only after confirming the native binary supports SQLite.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('expo-sqlite/localStorage/install');
}
