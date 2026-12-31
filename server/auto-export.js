import { exportDatabase } from "./export-database.js";

// Serialize snapshots so two registrations cannot overwrite a newer export.
export function createRegistrationExporter(filename, directory) {
  let queue = Promise.resolve();
  return () => {
    const pending = queue.then(() =>
      exportDatabase(filename, directory, { sqlOnly: true }),
    );
    queue = pending.catch(() => {});
    return pending;
  };
}
