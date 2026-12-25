import { useEffect, useState, type FormEvent } from "react";
import { ensureDailyActionPool, startDailyActionResetScheduler } from "./infrastructure/local/daily-action-service";
import { getGameplayMode, getLocalCharacter } from "./infrastructure/local/solo-save-service";
import { ensureNightlyBackup, startNightlyBackupScheduler } from "./infrastructure/local/backup-service";
import type { DailyActionPool } from "./domain/actions/daily-actions";
import type { CharacterSave } from "./domain/character/local-save-types";
import { CLASSES, RACES } from "./domain/character/character-catalog";
import { createLocalCharacter } from "./application/character/create-local-character";
import { advanceSoloJourney } from "./application/exploration/advance-solo-journey";
import { COMMON_MAP_UNLOCK_AT, getJourneyLocation } from "./domain/exploration/journey-route";
import { getStarterQuestProgress } from "./domain/exploration/starter-quest";
import { sharedAccountService } from "./infrastructure/auth/runtime-account-service";
import type { SharedAccountSession } from "./infrastructure/auth/shared-account-service";

function payloadText(character: CharacterSave, key: string): string {
  const value = character.payload[key];
  return typeof value === "string" ? value : "";
}

function payloadNumber(character: CharacterSave, key: string): number {
  const value = character.payload[key];
  return typeof value === "number" ? value : 0;
}

function readJourneyView(character: CharacterSave) {
  const value = character.payload.journey;
  const journey = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const movesCompleted = typeof journey.movesCompleted === "number" ? journey.movesCompleted : 0;
  const currentLocationId = typeof journey.currentLocationId === "string" ? journey.currentLocationId : "homeland";
  return {
    movesCompleted,
    currentLocation: getJourneyLocation(currentLocationId),
    commonMapUnlocked: journey.commonMapUnlocked === true,
    questProgress: getStarterQuestProgress(journey)
  };
}

export default function App() {
  const [pool, setPool] = useState<DailyActionPool | null>(null);
  const [mode, setMode] = useState<"solo" | "group">("solo");
  const [backupStatus, setBackupStatus] = useState("Σύνδεσε τον λογαριασμό σου για να ανοίξει η προσωπική αποθήκευση.");
  const [storageReady, setStorageReady] = useState(false);
  const [character, setCharacter] = useState<CharacterSave | null>(null);
  const [characterReady, setCharacterReady] = useState(false);
  const [account, setAccount] = useState<SharedAccountSession | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [credentialMode, setCredentialMode] = useState<"pin" | "password">("pin");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authReady, setAuthReady] = useState(false);
  const [characterName, setCharacterName] = useState("");
  const [raceId, setRaceId] = useState("human");
  const [classId, setClassId] = useState("warrior");
  const [characterBusy, setCharacterBusy] = useState(false);
  const [characterMessage, setCharacterMessage] = useState("");
  const [journeyBusy, setJourneyBusy] = useState(false);
  const [journeyMessage, setJourneyMessage] = useState("");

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

  useEffect(() => {
    const profileId = account?.membership?.status === "active" ? account.profile.id : null;
    if (!authReady || !profileId) {
      setPool(null);
      setCharacter(null);
      setCharacterReady(true);
      setStorageReady(false);
      setMode("solo");
      return;
    }

    let active = true;
    const refresh = async () => {
      try {
        const currentMode = await getGameplayMode(profileId);
        if (!active) return;
        setMode(currentMode);
        if (currentMode === "solo") {
          const backup = await ensureNightlyBackup(profileId);
          const currentPool = await ensureDailyActionPool(profileId);
          const currentCharacter = await getLocalCharacter(profileId);
          if (!active) return;
          setPool(currentPool);
          setCharacter(currentCharacter ?? null);
          setCharacterReady(true);
          setBackupStatus(
            backup.created
              ? "Δημιουργήθηκε τοπικό αντίγραφο ασφαλείας."
              : "Η τοπική αποθήκευση είναι ενημερωμένη."
          );
        } else {
          setPool(null);
          setCharacter(await getLocalCharacter(profileId) ?? null);
          setCharacterReady(true);
          setBackupStatus("Η προσωπική πρόοδος ακολουθεί την επιβεβαιωμένη ομαδική κατάσταση του server.");
        }
        setStorageReady(true);
      } catch {
        if (!active) return;
        setBackupStatus("Δεν ήταν δυνατός ο έλεγχος της τοπικής αποθήκευσης.");
        setStorageReady(false);
        setCharacterReady(true);
      }
    };

    setCharacterReady(false);
    void refresh();
    const stopBackupScheduler = startNightlyBackupScheduler(profileId, () => { void refresh(); });
    const stopActionScheduler = startDailyActionResetScheduler(profileId, (nextPool) => {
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
  }, [authReady, account?.profile.id, account?.membership?.status]);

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
      setPool(null);
      setCharacter(null);
      setAuthMessage("Αποσυνδέθηκες από τον κοινό λογαριασμό.");
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : "Η αποσύνδεση απέτυχε.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function continueJourney() {
    if (!account || !character || journeyBusy || mode !== "solo") return;
    setJourneyBusy(true);
    setJourneyMessage("");
    try {
      const result = await advanceSoloJourney(account.profile.id);
      setCharacter(result.character);
      setPool(await ensureDailyActionPool(account.profile.id));
      setJourneyMessage(
        result.commonMapUnlocked
          ? "Η πύλη άνοιξε. Καταγράφηκε η πρόσβαση στον κοινό χάρτη."
          : result.revealedLocation
            ? "Ανακαλύφθηκε νέα τοποθεσία: " + result.revealedLocation.name
            : "Η εξερεύνηση συνεχίζεται. Κάθε τέταρτη κίνηση αποκαλύπτει νέο τόπο."
      );
    } catch (error) {
      setJourneyMessage(error instanceof Error ? error.message : "Η εξερεύνηση δεν ολοκληρώθηκε.");
    } finally {
      setJourneyBusy(false);
    }
  }

  async function submitCharacter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!account || account.membership?.status !== "active" || characterBusy) return;
    setCharacterBusy(true);
    setCharacterMessage("");
    try {
      const created = await createLocalCharacter({
        profileId: account.profile.id,
        name: characterName,
        raceId,
        classId
      });
      setCharacter(created);
      setPool(await ensureDailyActionPool(account.profile.id));
      setCharacterMessage("Ο χαρακτήρας δημιουργήθηκε και αποθηκεύτηκε τοπικά.");
    } catch (error) {
      setCharacterMessage(error instanceof Error ? error.message : "Δεν ήταν δυνατή η δημιουργία χαρακτήρα.");
    } finally {
      setCharacterBusy(false);
    }
  }

  const journeyView = character ? readJourneyView(character) : null;
  const selectedRace = RACES.find((race) => race.id === raceId);
  const selectedClass = CLASSES.find((item) => item.id === classId);
  const hasActiveMembership = account?.membership?.status === "active";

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
          Ένας ζωντανός κόσμος High Fantasy. Η προσωπική σου πρόοδος solo αποθηκεύεται
          στη συσκευή σου, ενώ οι κοινές περιπέτειες επικυρώνονται από τον server.
        </p>
      </section>

      <section className="account-panel" aria-live="polite">
        <div className="account-heading">
          <div>
            <p className="eyebrow">ΚΟΙΝΗ ΤΑΥΤΟΤΗΤΑ</p>
            <h2>Λογαριασμός</h2>
          </div>
          {account?.membership?.status === "active" && (
            <span className="account-status">Time By Pass ενεργό</span>
          )}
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
              <div className="auth-credential-mode" aria-label="Τρόπος πρόσβασης">
                <button type="button" className={credentialMode === "pin" ? "selected" : ""} onClick={() => { setCredentialMode("pin"); setPassword(""); }}>
                  PIN
                </button>
                <button type="button" className={credentialMode === "password" ? "selected" : ""} onClick={() => { setCredentialMode("password"); setPassword(""); }}>
                  Κωδικός
                </button>
              </div>
              <label>
                {credentialMode === "pin" ? "PIN (4–12 ψηφία)" : "Κωδικός (6–20 χαρακτήρες)"}
                <input
                  type={credentialMode === "pin" ? "text" : "password"}
                  inputMode={credentialMode === "pin" ? "numeric" : "text"}
                  pattern={credentialMode === "pin" ? "[0-9]{4,12}" : undefined}
                  autoComplete={credentialMode === "pin" ? "one-time-code" : authMode === "register" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(credentialMode === "pin" ? event.target.value.replace(/\\D/g, "").slice(0, 12) : event.target.value.slice(0, authMode === "register" ? 20 : 128))}
                  minLength={credentialMode === "pin" ? 4 : 6}
                  maxLength={credentialMode === "pin" ? 12 : authMode === "register" ? 20 : 128}
                  required
                />
                <small>{credentialMode === "pin"
                  ? "Χρησιμοποίησε μόνο αριθμούς. Επιτρέπονται 4 έως 12 ψηφία."
                  : authMode === "register"
                    ? "Επίλεξε κωδικό από 6 έως 20 χαρακτήρες."
                    : "Για παλαιότερους λογαριασμούς επιτρέπονται και μεγαλύτεροι κωδικοί."}</small>
              </label>
              <button className="gold-button" type="submit" disabled={authBusy || !username.trim() || (credentialMode === "pin" ? !/^\\d{4,12}$/.test(password) : password.length < 6 || (authMode === "register" && password.length > 20))}>
                {authBusy ? "Παρακαλώ περίμενε…" : authMode === "register" ? "Δημιουργία λογαριασμού" : "Σύνδεση"}
              </button>
            </form>
          </>
        )}
        {authMessage && <p className="account-feedback">{authMessage}</p>}
      </section>

      {hasActiveMembership && (
        <section className="character-panel" aria-live="polite">
          {!characterReady ? (
            <p className="account-feedback">Έλεγχος προσωπικού χαρακτήρα…</p>
          ) : character ? (
            <>
              <div className="character-card-heading">
                <div>
                  <p className="eyebrow">Ο ΗΡΩΑΣ ΣΟΥ</p>
                  <h2>{payloadText(character, "name")}</h2>
                  <p className="character-subtitle">
                    {RACES.find((race) => race.id === payloadText(character, "raceId"))?.name ?? "Άγνωστη φυλή"}
                    {" · "}
                    {CLASSES.find((item) => item.id === payloadText(character, "classId"))?.name ?? "Άγνωστη κλάση"}
                  </p>
                </div>
                <div className="character-level">
                  <span>LEVEL</span>
                  <strong>{payloadNumber(character, "level")}</strong>
                </div>
              </div>
              <div className="character-stats">
                {Object.entries((character.payload.attributes ?? {}) as Record<string, unknown>).map(([key, value]) => (
                  <div className="character-stat" key={key}>
                    <span>{({
                      strength: "Δύναμη", vitality: "Ζωτικότητα", endurance: "Αντοχή",
                      agility: "Ευκινησία", intelligence: "Νοημοσύνη", wisdom: "Σοφία", luck: "Τύχη"
                    } as Record<string, string>)[key] ?? key}</span>
                    <strong>{typeof value === "number" ? value : "—"}</strong>
                  </div>
                ))}
              </div>
              <p className="character-footnote">XP: {payloadNumber(character, "experience")} · Αποθήκευση: {mode === "solo" ? "Τοπική" : "Server"}</p>
              {journeyView && (
                <div className="journey-panel">
                  <div className="journey-heading">
                    <div>
                      <p className="eyebrow">ΠΡΟΣΩΠΙΚΗ ΕΞΕΡΕΥΝΗΣΗ</p>
                      <h3>{journeyView.commonMapUnlocked ? "Ο κοινός χάρτης είναι ανοιχτός" : "Το μονοπάτι προς τον κοινό κόσμο"}</h3>
                    </div>
                    <strong>{Math.min(journeyView.movesCompleted, COMMON_MAP_UNLOCK_AT)} / {COMMON_MAP_UNLOCK_AT}</strong>
                  </div>
                  <progress className="journey-progress" max={COMMON_MAP_UNLOCK_AT} value={Math.min(journeyView.movesCompleted, COMMON_MAP_UNLOCK_AT)} />
                  <section className="starter-quest" aria-label="Ενεργή αποστολή">
                    <p className="eyebrow">ΕΝΕΡΓΗ ΑΠΟΣΤΟΛΗ</p>
                    <h4>{journeyView.questProgress.title}</h4>
                    <p>{journeyView.questProgress.description}</p>
                    <ul>
                      <li className={journeyView.questProgress.movesCompleted >= journeyView.questProgress.movesRequired ? "is-complete" : ""}>
                        <span>Ακολούθησε το αρχαίο μονοπάτι</span>
                        <strong>{journeyView.questProgress.movesCompleted}/{journeyView.questProgress.movesRequired}</strong>
                      </li>
                      <li className={journeyView.questProgress.landmarksDiscovered >= journeyView.questProgress.landmarksRequired ? "is-complete" : ""}>
                        <span>Ανακάλυψε τα έξι ορόσημα</span>
                        <strong>{journeyView.questProgress.landmarksDiscovered}/{journeyView.questProgress.landmarksRequired}</strong>
                      </li>
                    </ul>
                    <p className="quest-reward">Ανταμοιβή: Πρόσβαση στον κοινό χάρτη · {journeyView.questProgress.completed ? "Ολοκληρώθηκε" : "Σε εξέλιξη"}</p>
                  </section>
                  <p className="journey-location"><span>Τρέχουσα τοποθεσία</span><strong>{journeyView.currentLocation.name}</strong></p>
                  <p className="journey-description">{journeyView.commonMapUnlocked
                    ? "Η πύλη άνοιξε και καταγράφηκε το δικαίωμα πρόσβασης στον κοινό χάρτη. Η προβολή του χάρτη θα προστεθεί στο επόμενο στάδιο."
                    : journeyView.currentLocation.description + " Χρειάζονται " + (COMMON_MAP_UNLOCK_AT - journeyView.movesCompleted) + " ακόμη κινήσεις για να ανοίξει ο κοινός χάρτης."}</p>
                  {!journeyView.commonMapUnlocked && (
                    <button className="gold-button journey-button" type="button" onClick={continueJourney} disabled={journeyBusy || mode !== "solo" || !pool || pool.remaining < 1}>
                      {journeyBusy ? "Εξερεύνηση…" : "Συνέχισε την εξερεύνηση · 1 κίνηση"}
                    </button>
                  )}
                  {journeyMessage && <p className="account-feedback">{journeyMessage}</p>}
                  <small className="journey-rule">Κάθε τέταρτη κίνηση αποκαλύπτει ένα νέο ορόσημο. Η πρόοδος είναι προσωπική και αποθηκεύεται τοπικά.</small>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="eyebrow">ΔΗΜΙΟΥΡΓΙΑ ΧΑΡΑΚΤΗΡΑ</p>
              <h2>Διάλεξε την αρχή της ιστορίας σου.</h2>
              <p className="character-intro">Ένας χαρακτήρας για όλη την πορεία σου, είτε ταξιδεύεις μόνος είτε με ομάδα.</p>
              <form className="character-form" onSubmit={submitCharacter}>
                <label>
                  Όνομα ήρωα
                  <input value={characterName} onChange={(event) => setCharacterName(event.target.value)} minLength={2} maxLength={20} placeholder="Π.χ. Arion Vale" required />
                </label>
                <div className="character-choice-grid">
                  <label>
                    Φυλή
                    <select value={raceId} onChange={(event) => setRaceId(event.target.value)}>
                      {RACES.map((race) => <option value={race.id} key={race.id}>{race.name}</option>)}
                    </select>
                    <small>{selectedRace?.description}</small>
                  </label>
                  <label>
                    Κλάση
                    <select value={classId} onChange={(event) => setClassId(event.target.value)}>
                      {CLASSES.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                    </select>
                    <small>{selectedClass?.description}</small>
                  </label>
                </div>
                <div className="character-starting-note">
                  <span>LEVEL 1</span>
                  <span>7 βασικά χαρακτηριστικά</span>
                  <span>8 κενές θέσεις εξοπλισμού</span>
                </div>
                <button className="gold-button" type="submit" disabled={characterBusy || characterName.trim().length < 2}>
                  {characterBusy ? "Δημιουργία…" : "Δημιουργία χαρακτήρα"}
                </button>
              </form>
              {characterMessage && <p className="account-feedback">{characterMessage}</p>}
            </>
          )}
        </section>
      )}

      <section className="status-grid" aria-live="polite">
        <article className="status-card">
          <span className="card-label">Ημερήσιες κινήσεις</span>
          <strong className="action-count">{hasActiveMembership && mode === "solo" && pool ? pool.remaining : "—"}<small> / 24</small></strong>
          <p>{mode === "solo" ? "Πλήρης ανανέωση στις 00:00 · Europe/Athens" : "Επιβεβαιώνεται από τον server"}</p>
        </article>
        <article className="status-card">
          <span className="card-label">Τοπικό αντίγραφο</span>
          <strong className="status-value">{storageReady ? "Ενεργό" : "Αναμονή"}</strong>
          <p>{backupStatus}</p>
        </article>
      </section>

      <section className="notice-panel">
        <h3>Ενεργή υποδομή</h3>
        <ul>
          <li>Προσωπικός χαρακτήρας με απομόνωση δεδομένων ανά λογαριασμό.</li>
          <li>Τοπική βάση IndexedDB και νυχτερινά αντίγραφα ασφαλείας.</li>
          <li>24 κινήσεις που ανανεώνονται κάθε μεσάνυχτα στην ώρα Ελλάδας.</li>
          <li>Κοινή ταυτότητα με ανεξάρτητη συμμετοχή Time By Pass.</li>
          <li>Offline app shell μέσω PWA και Service Worker.</li>
        </ul>
        <p className="muted-note">
          Η δημιουργία χαρακτήρα είναι το πρώτο solo βήμα. Οι μάχες, οι αποστολές
          και η ομαδική λειτουργία θα προστεθούν με server-side επικύρωση.
        </p>
      </section>

      <footer className="app-footer">TIME BY PASS · FOUNDATION 0.3</footer>
    </main>
  );
}
