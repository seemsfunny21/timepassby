const enemies = {
  wolf: { name: "Λύκος των Σκιών", kind: "Τέρας", icon: "🐺", level: 2, health: "Χαμηλή", attack: "Γρήγορες επιθέσεις", defense: "Χαμηλή", difficulty: "Εύκολη", reward: "Εμπειρία και υλικά", loot: "Γούνα, κυνόδοντες" },
  ogre: { name: "Τρολ των Βράχων", kind: "Τέρας", icon: "👹", level: 5, health: "Υψηλή", attack: "Ισχυρά χτυπήματα", defense: "Μέτρια", difficulty: "Μέτρια", reward: "Περισσότερη εμπειρία", loot: "Πέτρινα θραύσματα, εξοπλισμός" },
  wraith: { name: "Στοιχειό της Ομίχλης", kind: "Τέρας", icon: "👻", level: 7, health: "Μέτρια", attack: "Μαγικές επιθέσεις", defense: "Υψηλή", difficulty: "Δύσκολη", reward: "Εμπειρία και σπάνια υλικά", loot: "Αιθέριο απόσταγμα" },
  captain: { name: "Φρουρός-Αρχηγός", kind: "Μικρός αρχηγός", icon: "♛", level: 10, health: "Υψηλή", attack: "Συνδυαστικές επιθέσεις", defense: "Υψηλή", difficulty: "Πολύ δύσκολη", reward: "Μεγάλη εμπειρία", loot: "Κλειδί, εξοπλισμός αρχηγού" },
  beast: { name: "Αρχαίο Θηρίο", kind: "Τέρας", icon: "🐉", level: 12, health: "Πολύ υψηλή", attack: "Καταστροφικές επιθέσεις", defense: "Υψηλή", difficulty: "Εξαιρετικά δύσκολη", reward: "Σπάνια ανταμοιβή", loot: "Άγνωστο" }
};
const backdrop = document.getElementById("modal-backdrop");
const content = document.getElementById("modal-content");
let selectedEnemy = null;

function openCard(markup) {
  content.innerHTML = markup;
  backdrop.hidden = false;
  document.getElementById("close-modal").focus();
}
function closeCard() { backdrop.hidden = true; selectedEnemy = null; }
function showEnemy(enemy) {
  selectedEnemy = enemy;
  openCard(`
    <div class="eyebrow">${enemy.kind.toUpperCase()}</div>
    <h2 class="card-title" id="modal-title">${enemy.name}</h2>
    <p class="card-subtitle">Αναγνωρισμένη απειλή στον χάρτη</p>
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
      <button class="action-button" id="start-battle" type="button">Μάχη</button>
      <button class="action-button secondary" id="cancel-battle" type="button">Επιστροφή</button>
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
    <div class="result-status">Η μάχη είναι έτοιμη να υπολογιστεί</div>
    <div class="card-section"><h3>Αποτελέσματα</h3><p>Δεν έχει οριστεί ακόμη ο μηχανισμός υπολογισμού μάχης. Τα XP, η έκβαση, οι απώλειες και τα λάφυρα θα συνδεθούν όταν καθορίσουμε τους κανόνες μάχης.</p></div>
    <div class="card-actions"><button class="action-button secondary" id="back-to-enemy" type="button">Κάρτα εχθρού</button><button class="action-button" id="finish-battle" type="button">Κλείσιμο</button></div>`);
  document.getElementById("back-to-enemy").addEventListener("click", () => showEnemy(enemy));
  document.getElementById("finish-battle").addEventListener("click", closeCard);
}
function showProfile() {
  openCard(`
    <div class="eyebrow">ΠΡΟΦΙΛ ΗΡΩΑ</div>
    <h2 class="card-title" id="modal-title">Ο ήρωάς σου</h2>
    <p class="card-subtitle">Η προσωπική σου κάρτα περιπέτειας</p>
    <div class="profile-art" aria-hidden="true">⚔</div>
    <div class="profile-list">
      <div class="profile-row"><span>Επίπεδο</span><strong>1</strong></div>
      <div class="profile-row"><span>Φυλή</span><strong>Δεν έχει επιλεγεί</strong></div>
      <div class="profile-row"><span>Αντικείμενα</span><strong>—</strong></div>
      <div class="profile-row"><span>Ομάδα</span><strong>Δεν υπάρχει ομάδα</strong></div>
      <div class="profile-row"><span>Εμπειρία</span><strong>0 XP</strong></div>
    </div>
    <div class="card-actions"><button class="action-button secondary" id="close-profile" type="button">Κλείσιμο</button></div>`);
  document.getElementById("close-profile").addEventListener("click", closeCard);
}
document.querySelectorAll(".enemy-marker").forEach(button => {
  button.addEventListener("click", () => showEnemy(enemies[button.dataset.enemy]));
});
document.getElementById("open-profile").addEventListener("click", showProfile);
document.getElementById("close-modal").addEventListener("click", closeCard);
backdrop.addEventListener("click", event => { if (event.target === backdrop) closeCard(); });
document.addEventListener("keydown", event => { if (event.key === "Escape" && !backdrop.hidden) closeCard(); });
