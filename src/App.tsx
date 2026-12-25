import { useEffect, useState, type FormEvent } from "react";
import { ensureDailyActionPool, startDailyActionResetScheduler } from "./infrastructure/local/daily-action-service";
import { getGameplayMode } from "./infrastructure/local/solo-save-service";
import { ensureNightlyBackup, startNightlyBackupScheduler } from "./infrastructure/local/backup-service";
import type { DailyActionPool } from "./domain/actions/daily-actions";
import { sharedAccountService } from "./infrastructure/auth/runtime-account-service";
import type { SharedAccountSession } from "./infrastructure/auth/shared-account-service";

export default function App() {
  const [pool, setPool] = useState<DailyActionPool | null>(null);
  const [mode, setMode] = useState<"solo" | "group">("solo");
  const [backupStatus, setBackupStatus] = useState("Έλεγχος τοπικής αποθήκευσης…");
  const [storageReady, setStorageReady] = useState(false);
  const [account, setAccount] = useState<SharedAccountSession | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const currentMode = await getGameplayMode();
        if (!active) return;
        setMode(currentMode);
        if (currentMode === "solo") {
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

  useEffect(() => {
    let active = true;
    if (!sharedAccountService) {
      setAuthReady(true);
      return;
    }
    void sharedAccountService.restoreSession()
      .then((session) => {
        if (active) setAccount(session);
      })
      .catch(() => {
        if (active) setAuthMessage("Δεν ήταν δυνατός ο έλεγχος της σύνδεσης. Δοκίμασε ξανά.");
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => { active = false; };
  }, []);

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!sharedAccountService || authBusy) return;
    setAuthBusy(true);
    setAuthMessage("");
    try {
      const session = authMode === "register"
        ? await sharedAccountService.register({ username: username.trim(), password })
        : await sharedAccountService.login(username.trim(), password);
      setAccount(session);
      setPassword("");
      setAuthMessage(
        session.membership?.status === "active"
          ? "Ο λογαριασμός Time By Pass είναι ενεργός."
          : "Ο κοινός λογαριασμός συνδέθηκε. Ενεργοποίησε τη συμμετοχή σου στο Time By Pass."
      );
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Η σύνδεση απέτυχε.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function activateMembership() {
    if (!sharedAccountService || authBusy) return;
    setAuthBusy(true);
    setAuthMessage("");
    try {
      const session = await sharedAccountService.activateTimeByPass();
      setAccount(session);
      setAuthMessage("Η συμμετοχή στο Time By Pass ενεργοποιήθηκε.");
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Η ενεργοποίηση απέτυχε.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function logout() {
    if (!sharedAccountService || authBusy) return;
    setAuthBusy(true);
    try {
      await sharedAccountService.logout();
      setAccount(null);
      setAuthMessage("Αποσυνδέθηκες από τον κοινό λογαριασμό.");
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Η αποσύνδεση απέτυχε.");
    } finally {
      setAuthBusy(false);
    }
  }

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
          Η προσωπική σου πρόοδος solo αποθηκεύεται στη συσκευή. Ο κοινός λογαριασμός
          ενεργοποιείται ξεχωριστά για το Time By Pass.
        </p>
      </section>

      <section className="account-panel" aria-live="polite">
        <div className="account-heading">
          <div>
            <p className="eyebrow">ΚΟΙΝΗ ΤΑΥΤΟΤΗΤΑ</p>
            <h2>Λογαριασμός</h2>
          </div>
          {#if account?.membership?.status === "active"}
            <span className="account-status">Time By Pass ενεργό</span>
          {/if}
        </div>
        {!sharedAccountService ? (
          <p className="muted-note">Η υπηρεσία λογαριασμού δεν έχει ρυθμιστεί ακόμη. Η solo τοπική λειτουργία παραμένει διαθέσιμη.</p>
        ) : !authReady ? (
          <p className="account-feedback">Έλεγχος σύνδεσης…</p>
        ) : account ? (
          <div className="account-signed-in">
            <div>
              <strong>{account.profile.displayName || account.profile.display_name || account.profile.username}</strong>
              <p>{account.membership?.status === "active" ? "Ενεργή συμμετοχή στο Time By Pass" : "Ο κοινός λογαριασμός δεν έχει ακόμη συμμετοχή στο Time By Pass."}</p>
              {account.linkedApps.length > 0 && <small>Συνδεδεμένες εφαρμογές: {account.linkedApps.join(", ")}</small>}
            </div>
            {account.membership?.status !== "active" && (
              <button className="gold-button" type="button" onClick={activateMembership} disabled={authBusy}>
                {authBusy ? "Ενεργοποίηση…" : "Ενεργοποίηση Time By Pass"}
              </button>
            )}
            <button className="quiet-button" type="button" onClick={logout} disabled={authBusy}>Αποσύνδεση</button>
          </div>
        ) : (
          <>
            <div className="auth-tabs">
              <button type="button" className={authMode === "login" ? "selected" : ""} onClick={() => setAuthMode("login")}>Σύνδεση</button>
              <button type="button" className={authMode === "register" ? "selected" : ""} onClick={() => setAuthMode("register")}>Εγγραφή</button>
            </div>
            <form className="account-form" onSubmit={submitAccount}>
              <label>
                Ψευδώνυμο
                <input autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} maxLength={32} required />
              </label>
              <label>
                Κωδικός
                <input type="password" autoComplete={authMode === "register" ? "new-password" : "current-password"} value={password} onChange={(event) => setPassword(event.target.value)} minLength={authMode === "register" ? 10 : 1} maxLength={128} required />
              </label>
              <button className="gold-button" type="submit" disabled={authBusy || !username.trim() || !password}>
                {authBusy ? "Παρακαλώ περίμενε…" : authMode === "register" ? "Δημιουργία λογαριασμού" : "Σύνδεση"}
              </button>
            </form>
          </>
        )}
        {authMessage && <p className="account-feedback">{authMessage}</p>}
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
          <li>Κοινή ταυτότητα με ανεξάρτητη συμμετοχή Time By Pass.</li>
          <li>Offline app shell μέσω PWA και Service Worker.</li>
        </ul>
        <p className="muted-note">
          Η ομαδική είσοδος θα ενεργοποιηθεί όταν ολοκληρωθούν οι server-side
          προσκλήσεις, η επικύρωση εισαγωγής χαρακτήρα και ο συγχρονισμός.
        </p>
      </section>

      <footer className="app-footer">TIME BY PASS · FOUNDATION 0.2</footer>
    </main>
  );
}
