/* Time By Pass — προσωρινό περιεχόμενο πρωτοτύπου.
   Η μετακίνηση είναι ελεύθερη. Κόστος ενέργειας θα έχουν οι δραστηριότητες,
   όταν οριστούν οι τελικοί κανόνες τους. */
const enemies = {
  wolf: { name: "Λύκος των Σκιών", kind: "Τέρας", icon: "🐺", level: 2, health: "Χαμηλή", attack: "Γρήγορες επιθέσεις", defense: "Χαμηλή", difficulty: "Εύκολη", reward: "Εμπειρία και υλικά", loot: "Γούνα, κυνόδοντες" },
  ogre: { name: "Τρολ των Βράχων", kind: "Τέρας", icon: "👹", level: 5, health: "Υψηλή", attack: "Ισχυρά χτυπήματα", defense: "Μέτρια", difficulty: "Μέτρια", reward: "Περισσότερη εμπειρία", loot: "Πέτρινα θραύσματα, εξοπλισμός" },
  wraith: { name: "Στοιχειό της Ομίχλης", kind: "Τέρας", icon: "👻", level: 7, health: "Μέτρια", attack: "Μαγικές επιθέσεις", defense: "Υψηλή", difficulty: "Δύσκολη", reward: "Εμπειρία και σπάνια υλικά", loot: "Αιθέριο απόσταγμα" },
  captain: { name: "Φρουρός-Αρχηγός", kind: "Μικρός αρχηγός", icon: "♛", level: 10, health: "Υψηλή", attack: "Συνδυαστικές επιθέσεις", defense: "Υψηλή", difficulty: "Πολύ δύσκολη", reward: "Μεγάλη εμπειρία", loot: "Κλειδί, εξοπλισμός αρχηγού" },
  beast: { name: "Αρχαίο Θηρίο", kind: "Τέρας", icon: "🐉", level: 12, health: "Πολύ υψηλή", attack: "Καταστροφικές επιθέσεις", defense: "Υψηλή", difficulty: "Εξαιρετικά δύσκολη", reward: "Σπάνια ανταμοιβή", loot: "Άγνωστο" }
};
const races = {
  dwarf: { name: "Νάνοι", home: "Οικισμός Νάνων", className: "Πολεμιστής", avatar: "assets/races/dwarf-warrior.svg", role: "Αντοχή, άμυνα και βαριά όπλα." },
  elf: { name: "Ξωτικά", home: "Οικισμός Ξωτικών", className: "Τοξότης", avatar: "assets/races/elf-archer.svg", role: "Ταχύτητα, ακρίβεια και επιθέσεις από απόσταση." },
  human: { name: "Άνθρωποι", home: "Οικισμός Ανθρώπων", className: "Μάγος", avatar: "assets/races/human-mage.svg", role: "Ξόρκια, στοιχειακή μαγεία και υποστήριξη." },
  orc: { name: "Ορκ", home: "Οικισμός Ορκ", className: "Βάρβαρος", avatar: "assets/races/orc-berserker.svg", role: "Ωμή δύναμη, οργή και ισχυρά χτυπήματα." }
};
const locations = {
  "human-home": { name: "Οικισμός Ανθρώπων", description: "Η αφετηρία της φυλής των Ανθρώπων." },
  "elf-home": { name: "Οικισμός Ξωτικών", description: "Η αφετηρία της φυλής των Ξωτικών." },
  "dwarf-home": { name: "Οικισμός Νάνων", description: "Η αφετηρία της φυλής των Νάνων." },
  "orc-home": { name: "Οικισμός Ορκ", description: "Η αφετηρία της φυλής των Ορκ." },
  "shadow-wood": { name: "Σκιερό Δάσος", description: "Μια περιοχή όπου έχει εντοπιστεί απειλή." },
  "rock-pass": { name: "Πέρασμα των Βράχων", description: "Ένα δύσβατο πέρασμα με επικίνδυνους κατοίκους." },
  "mist-marsh": { name: "Έλος της Ομίχλης", description: "Μια ομιχλώδης και επικίνδυνη περιοχή." },
  "watchtower": { name: "Παλιός Πύργος", description: "Ένα οχυρωμένο σημείο υπό τον έλεγχο αρχηγού." },
  "ancient-vale": { name: "Αρχαία Κοιλάδα", description: "Μια απομονωμένη περιοχή με ισχυρή απειλή." },
  "great-castle": { name: "Το Κεντρικό Κάστρο", description: "Η έδρα του Μεγάλου Αρχηγού." }
};
const backdrop = document.getElementById("modal-backdrop");
const content = document.getElementById("modal-content");
const currentLocationLabel = document.getElementById("current-location");
const mapCanvas = document.querySelector(".map-markers");
const travelerToken = document.getElementById("traveler-token");
let selectedEnemy = null;
let currentLocation = null;
let lastFocusedElement = null;

function openCard(markup) {
  lastFocusedElement = document.activeElement;
  content.innerHTML = markup;
  backdrop.hidden = false;
  document.getElementById("close-modal").focus();
}
function closeCard() {
  backdrop.hidden = true;
  selectedEnemy = null;
  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") lastFocusedElement.focus();
}
function travelTo(locationId) {
  const location = locations[locationId];
  if (!location) return;
  currentLocation = locationId;
  currentLocationLabel.textContent = location.name;
  document.querySelectorAll(".map-point").forEach(point => {
    point.classList.toggle("is-current", point.dataset.location === currentLocation);
    point.setAttribute("aria-current", point.dataset.location === currentLocation ? "location" : "false");
  });
  const target = document.querySelector(`.map-point[data-location="${currentLocation}"]`);
  if (target && mapCanvas && travelerToken) {
    const targetRect = target.getBoundingClientRect();
    const mapRect = mapCanvas.getBoundingClientRect();
    travelerToken.style.left = `${targetRect.left - mapRect.left + targetRect.width / 2 + 28}px`;
    travelerToken.style.top = `${targetRect.top - mapRect.top + targetRect.height / 2}px`;
    travelerToken.hidden = false;
  }
}
function showLocation(locationId) {
  const location = locations[locationId];
  if (!location) return;
  travelTo(locationId);
  openCard(`
    <div class="eyebrow">ΤΟΠΟΘΕΣΙΑ</div>
    <h2 class="card-title" id="modal-title">${location.name}</h2>
    <p class="card-subtitle">Η μετακίνηση ολοκληρώθηκε χωρίς κόστος ενέργειας.</p>
    <div class="location-art" aria-hidden="true">⌖</div>
    <div class="card-section"><h3>Πληροφορίες</h3><p>${location.description}</p></div>
    ${locationId === "great-castle" ? '<div class="result-status">Ο Μεγάλος Αρχηγός βρίσκεται εδώ.</div><div class="card-section"><p>Τα χαρακτηριστικά και οι κανόνες αναμέτρησης θα προστεθούν όταν οριστούν.</p></div>' : ''}
    <div class="card-actions"><button class="action-button secondary" id="close-location" type="button">Κλείσιμο</button></div>`);
  document.getElementById("close-location").addEventListener("click", closeCard);
}
function showEnemy(enemy) {
  selectedEnemy = enemy;
  openCard(`
    <div class="eyebrow">${enemy.kind.toUpperCase()}</div>
    <h2 class="card-title" id="modal-title">${enemy.name}</h2>
    <p class="card-subtitle">Αναγνωρισμένη απειλή στην τρέχουσα τοποθεσία</p>
    <div class="enemy-art" aria-hidden="true">${enemy.icon}</div>
    <div class="info-grid">
      <div class="info-tile"><span>Επίπεδο</span><strong>${enemy.level}</strong></div>
      <div class="info-tile"><span>Δυσκολία</span><strong>${enemy.difficulty}</strong></div>
      <div class="info-tile"><span>Αντοχή</span><strong>${enemy.health}</strong></div>
      <div class="info-tile"><span>Άμυνα</span><strong>${enemy.defense}</strong></div>
    </div>
    <div class="card-section"><h3>Τρόπος επίθεσης</h3><p>${enemy.attack}</p></div>
    <div class="card-section"><h3>Πιθανές ανταμοιβές</h3><p>${enemy.reward}</p></div>
    <div class="card-section"><h3>Πιθανά λάφυρα</h3><p>${enemy.loot}</p></div>
    <div class="card-actions">
      <button class="action-button" id="start-battle" type="button">Μάχη · υπό ανάπτυξη</button>
      <button class="action-button secondary" id="cancel-battle" type="button">Κλείσιμο</button>
    </div>`);
  document.getElementById("start-battle").addEventListener("click", showBattleResult);
  document.getElementById("cancel-battle").addEventListener("click", closeCard);
}
function showBattleResult() {
  const enemy = selectedEnemy;
  if (!enemy) return;
  openCard(`
    <div class="eyebrow">ΑΝΑΜΕΤΡΗΣΗ</div>
    <h2 class="card-title" id="modal-title">Αποτέλεσμα μάχης</h2>
    <p class="card-subtitle">Αντίπαλος: ${enemy.name}</p>
    <div class="result-status">Το σύστημα μάχης δεν έχει οριστικοποιηθεί</div>
    <div class="card-section"><h3>Εκκρεμεί ορισμός κανόνων</h3><p>Δεν εκτελείται ακόμη πραγματική μάχη και δεν αφαιρείται ενέργεια. Θα συνδεθούν εδώ οι επιθέσεις, τα skills, η έκβαση, οι απώλειες, η εμπειρία και τα λάφυρα μόλις κλειδώσουν οι κανόνες.</p></div>
    <div class="card-actions"><button class="action-button secondary" id="back-to-enemy" type="button">Κάρτα εχθρού</button><button class="action-button" id="finish-battle" type="button">Κλείσιμο</button></div>`);
  document.getElementById("back-to-enemy").addEventListener("click", () => showEnemy(enemy));
  document.getElementById("finish-battle").addEventListener("click", closeCard);
}
function showProfile() {
  openCard(`
    <div class="eyebrow">ΠΡΟΦΙΛ ΠΑΙΚΤΗ</div>
    <h2 class="card-title" id="modal-title">Το προφίλ σου</h2>
    <div class="profile-art" aria-hidden="true">⚔</div>
    <div class="info-grid">
      <div class="info-tile"><span>Επίπεδο</span><strong>1</strong></div>
      <div class="info-tile"><span>Φυλή</span><strong>Δεν έχει επιλεγεί</strong></div>
      <div class="info-tile"><span>Κλάση</span><strong>Δεν έχει επιλεγεί</strong></div>
      <div class="info-tile"><span>Κατάσταση</span><strong>Νέος ήρωας</strong></div>
    </div>
    <div class="card-section"><p>Η δημιουργία χαρακτήρα, τα στατιστικά και η αποθήκευση προόδου θα προστεθούν σε επόμενο στάδιο.</p></div>
    <div class="card-actions"><button class="action-button secondary" id="close-profile" type="button">Κλείσιμο</button></div>`);
  document.getElementById("close-profile").addEventListener("click", closeCard);
}
function showRaces() {
  const raceCards = Object.values(races).map(race => `
    <article class="race-card">
      <img class="race-avatar" src="${race.avatar}" alt="Πορτρέτο φυλής ${race.name}">
      <div class="race-copy">
        <strong>${race.name}</strong>
        <span>Βασική κλάση: ${race.className}</span>
        <small>${race.role}</small>
      </div>
    </article>`).join("");
  openCard(`
    <div class="eyebrow">ΟΙ ΛΑΟΙ ΤΟΥ ΚΟΣΜΟΥ</div>
    <h2 class="card-title" id="modal-title">Οι τέσσερις φυλές</h2>
    <p class="card-subtitle">Κάθε φυλή έχει υποχρεωτική βασική κλάση.</p>
    <div class="race-grid">${raceCards}</div>
    <div class="card-section"><p>Νάνοι — Πολεμιστές · Ξωτικά — Τοξότες · Άνθρωποι — Μάγοι · Ορκ — Βάρβαροι.</p></div>
    <div class="card-actions"><button class="action-button secondary" id="close-races" type="button">Κλείσιμο</button></div>`);
  document.getElementById("close-races").addEventListener("click", closeCard);
}
function showTeam() {
  openCard(`
    <div class="eyebrow">ΣΥΝΕΡΓΑΣΙΑ</div>
    <h2 class="card-title" id="modal-title">Ομάδα</h2>
    <div class="result-status">Η λειτουργία ομάδας σχεδιάζεται</div>
    <div class="card-section"><h3>Τι θα περιλαμβάνει</h3><p>Μέλη ομάδας, προσκλήσεις, κοινές αποστολές, ομαδική εξερεύνηση και μάχες εναντίον ισχυρών αρχηγών.</p></div>
    <div class="card-section"><p>Δεν υπάρχει ακόμη ενεργό σύστημα ομάδων ή σύνδεση πολλών παικτών.</p></div>
    <div class="card-actions"><button class="action-button secondary" id="close-team" type="button">Κλείσιμο</button></div>`);
  document.getElementById("close-team").addEventListener("click", closeCard);
}
function showEvents() {
  openCard(`
    <div class="eyebrow">ΗΜΕΡΟΛΟΓΙΟ ΚΟΣΜΟΥ</div>
    <h2 class="card-title" id="modal-title">Μελλοντικά γεγονότα</h2>
    <div class="result-status">Δεν έχουν προγραμματιστεί γεγονότα</div>
    <div class="card-section"><h3>Μελλοντικές δυνατότητες</h3><p>Παγκόσμια γεγονότα, εποχικές εκδηλώσεις, εισβολές εχθρών, διαγωνισμοί φυλών και κοινές αποστολές.</p></div>
    <div class="card-section"><p>Η λειτουργία είναι προς το παρόν ενημερωτική. Δεν υπάρχουν ακόμη ενεργά συμβάντα ή ημερολόγιο.</p></div>
    <div class="card-actions"><button class="action-button secondary" id="close-events" type="button">Κλείσιμο</button></div>`);
  document.getElementById("close-events").addEventListener("click", closeCard);
}

document.querySelectorAll(".map-point").forEach(point => {
  point.addEventListener("click", () => {
    const enemy = point.dataset.enemy ? enemies[point.dataset.enemy] : null;
    if (enemy) {
      travelTo(point.dataset.location);
      showEnemy(enemy);
    } else {
      showLocation(point.dataset.location);
    }
  });
});
document.getElementById("open-profile").addEventListener("click", showProfile);
document.getElementById("open-team").addEventListener("click", showTeam);
document.getElementById("open-races").addEventListener("click", showRaces);
document.getElementById("open-events").addEventListener("click", showEvents);
window.addEventListener("resize", () => { if (currentLocation) travelTo(currentLocation); });
document.getElementById("close-modal").addEventListener("click", closeCard);
backdrop.addEventListener("click", event => { if (event.target === backdrop) closeCard(); });
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !backdrop.hidden) closeCard();
});