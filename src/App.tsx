import { useEffect, useState } from "react";
import { ensureDailyActionPool, startDailyActionResetScheduler } from "./infrastructure/local/daily-action-service";
import { getGameplayMode } from "./infrastructure/local/solo-save-service";
import { ensureNightlyBackup, startNightlyBackupScheduler } from "./infrastructure/local/backup-service";
import type { DailyActionPool } from "./domain/actions/daily-actions";

export default function App() {
  const [pool, setPool] = useState<DailyActionPool | null>(null);
  const [mode, setMode] = useState<"solo" | "group">("solo");
  const [backupStatus, setBackupStatus] = useState("Έλεγχος τοπικής αποθήκευσης…");
  const [storageReady, setStorageReady] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const currentMode = await getGameplayMode();
        if (!active) return;
        setMode(currentMode);
        if (currentMode === "solo") {
          // Catch up a missed previous-night backup before the midnight pool reset.
          const backup = await ensureNightlyBackup();
          const currentPool = await ensureDailyActionPool();
          if (!active) return;
          setPool(currentPool);
          setBackupStatus(
            backup.created
              ? "Δημιουργήθηκε τοπικό αντίγραφο ασφαλείας."
              : "Η τοπική αποθήκευση είναι ενημερωμένη."
          );
        } else {
          setPool(null);
          setBackupStatus("Η προσωπική πρόοδος ακολουθεί την επιβεβαιωμένη ομαδική κατάσταση του server.");
        }
        setStorageReady(true);
      } catch {
        if (!active) return;
        setBackupStatus("Δεν ήταν δυνατός ο έλεγχος της τοπικής αποθήκευσης.");
        setStorageReady(false);
      }
    };

    void refresh();
    const stopBackupScheduler = startNightlyBackupScheduler(() => { void refresh(); });
    const stopActionScheduler = startDailyActionResetScheduler((nextPool) => {
      if (active) setPool(nextPool);
    });
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      stopBackupScheduler();
      stopActionScheduler();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark" aria-hidden="true">T</div>
        <div>
          <p className="eyebrow">CHRONICLES OF A LIVING WORLD</p>
          <h1>Time By Pass</h1>
        </div>
        <span className="mode-pill">{mode === "solo" ? "Solo · τοπική λειτουργία" : "Ομαδική λειτουργία"}</span>
      </header>

      <section className="welcome-panel">
        <p className="eyebrow">Η ΑΡΧΗ ΤΟΥ ΤΑΞΙΔΙΟΥ</p>
        <h2>Ο κόσμος περιμένει.</h2>
        <p className="intro-copy">
          Η βασική υποδομή αποθήκευσης είναι ενεργή. Η πρόοδος solo παραμένει
          στη συσκευή και δεν αποστέλλεται στη Supabase.
        </p>
      </section>

      <section className="status-grid" aria-live="polite">
        <article className="status-card">
          <span className="card-label">Ημερήσιες κινήσεις</span>
          <strong className="action-count">{mode === "solo" && pool ? pool.remaining : "—"}<small> / 24</small></strong>
          <p>{mode === "solo" ? "Πλήρης ανανέωση στις 00:00 · Europe/Athens" : "Επιβεβαιώνεται από τον server"}</p>
        </article>
        <article className="status-card">
          <span className="card-label">Τοπικό αντίγραφο</span>
          <strong className="status-value">{storageReady ? "Ενεργό" : "Έλεγχος…"}</strong>
          <p>{backupStatus}</p>
        </article>
      </section>

      <section className="notice-panel">
        <h3>Ενεργή υποδομή</h3>
        <ul>
          <li>Τοπική βάση IndexedDB μέσω Dexie.</li>
          <li>24 κινήσεις που ανανεώνονται κάθε μεσάνυχτα στην ώρα Ελλάδας.</li>
          <li>Νυχτερινό backup στις 23:50 με διατήρηση επτά προηγούμενων αντιγράφων.</li>
          <li>Offline app shell μέσω PWA και Service Worker.</li>
        </ul>
        <p className="muted-note">
          Η είσοδος σε ομάδα και ο συγχρονισμός με server θα ενεργοποιηθούν
          όταν ολοκληρωθούν οι server λειτουργίες και η ασφαλής σύνδεση του παιχνιδιού.
        </p>
      </section>

      <footer className="app-footer">TIME BY PASS · FOUNDATION 0.1</footer>
    </main>
  );
}