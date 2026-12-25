/* Time By Pass — playable solo prototype.
   Οι αριθμητικές τιμές στο PROTOTYPE_RULES είναι προσωρινές τιμές δοκιμών,
   όχι οριστικοποιημένο game balance. Η πρόοδος αποθηκεύεται τοπικά. */
"use strict";

const SAVE_KEY = "time-by-pass-save-v1";
const PROTOTYPE_RULES = { maxEnergy: 10, energyRegenMinutes: 30, exploreCost: 2, battleCost: 3, potionCost: 12, potionHeal: 35, xpPerLevel: 100 };
const RACES = {
  dwarf: { name:"Νάνοι", className:"Πολεμιστής", home:"dwarf-home", avatar:"assets/races/dwarf-warrior.svg", role:"Αντοχή, άμυνα και βαριά όπλα.", hp:125, attack:12, defense:9, skills:["Βαρύ χτύπημα","Ασπίδα πέτρας","Σεισμική κρούση","Αντεπίθεση","Ρήγμα Θώρακα"] },
  elf: { name:"Ξωτικά", className:"Τοξότης", home:"elf-home", avatar:"assets/races/elf-archer.svg", role:"Ταχύτητα, ακρίβεια και επιθέσεις από απόσταση.", hp:95, attack:14, defense:5, skills:["Ακριβής βολή","Διπλό βέλος","Βέλος ακινητοποίησης","Καταιγισμός","Διαπεραστικό Βέλος"] },
  human: { name:"Άνθρωποι", className:"Μάγος", home:"human-home", avatar:"assets/races/human-mage.svg", role:"Ξόρκια, στοιχειακή μαγεία και υποστήριξη.", hp:100, attack:13, defense:6, skills:["Πύρινη σφαίρα","Παγωμένη λόγχη","Απόκρουση","Αστρική έκρηξη","Κεραυνός"] },
  orc: { name:"Ορκ", className:"Βάρβαρος", home:"orc-home", avatar:"assets/races/orc-berserker.svg", role:"Ωμή δύναμη, οργή και ισχυρά χτυπήματα.", hp:115, attack:16, defense:5, skills:["Οργισμένο χτύπημα","Αιμορραγία","Άγρια ορμή","Συντριβή","Κραυγή Πολέμου"] }
};
const SKILLS = {
  "Βαρύ χτύπημα":{power:18,desc:"Ισχυρό χτύπημα με βαρύ όπλο."},"Ασπίδα πέτρας":{power:8,desc:"Αμυντική στάση που μειώνει την επόμενη ζημιά."},"Σεισμική κρούση":{power:25,desc:"Κρούση μεγάλης ισχύος."},"Αντεπίθεση":{power:14,desc:"Χτύπημα μετά από επιτυχημένη άμυνα."},"Ρήγμα Θώρακα":{power:22,desc:"Συντριπτικό χτύπημα που διαπερνά την άμυνα."},
  "Ακριβής βολή":{power:19,desc:"Στοχευμένο βέλος μεγάλης ακρίβειας."},"Διπλό βέλος":{power:23,desc:"Δύο γρήγορα βέλη."},"Βέλος ακινητοποίησης":{power:12,desc:"Βέλος που περιορίζει τον αντίπαλο."},"Καταιγισμός":{power:28,desc:"Σειρά διαδοχικών βολών."},"Διαπεραστικό Βέλος":{power:24,desc:"Βέλος που διαπερνά ισχυρή πανοπλία."},
  "Πύρινη σφαίρα":{power:20,desc:"Επίθεση με στοιχειακή φωτιά."},"Παγωμένη λόγχη":{power:18,desc:"Μαγική λόγχη πάγου."},"Απόκρουση":{power:9,desc:"Προστατευτική μαγική ασπίδα."},"Αστρική έκρηξη":{power:29,desc:"Ισχυρή έκρηξη απόκρυφης ενέργειας."},"Κεραυνός":{power:26,desc:"Συγκεντρωμένη επίθεση ηλεκτρικής ενέργειας."},
  "Οργισμένο χτύπημα":{power:22,desc:"Ωμή δύναμη χωρίς τεχνάσματα."},"Αιμορραγία":{power:17,desc:"Βίαιο χτύπημα που εξασθενεί τον εχθρό."},"Άγρια ορμή":{power:25,desc:"Ορμητική επίθεση."},"Συντριβή":{power:30,desc:"Καταστροφικό χτύπημα."},"Κραυγή Πολέμου":{power:20,desc:"Η πολεμική οργή μετατρέπεται σε ισχυρή επίθεση."}
};
const ENEMIES = {
  wolf:{name:"Λύκος των Σκιών",kind:"Τέρας",icon:"🐺",level:2,hp:38,attack:8,defense:2,xp:28,gold:10,loot:"Γούνα του λύκου"},
  ogre:{name:"Τρολ των Βράχων",kind:"Τέρας",icon:"👹",level:5,hp:92,attack:14,defense:5,xp:65,gold:24,loot:"Πέτρινο θραύσμα"},
  wraith:{name:"Στοιχειό της Ομίχλης",kind:"Τέρας",icon:"👻",level:7,hp:112,attack:18,defense:7,xp:90,gold:35,loot:"Αιθέριο απόσταγμα"},
  captain:{name:"Φρουρός-Αρχηγός",kind:"Μικρός αρχηγός",icon:"♛",level:10,hp:175,attack:23,defense:10,xp:150,gold:70,loot:"Κλειδί του Πύργου"},
  beast:{name:"Αρχαίο Θηρίο",kind:"Αρχαίο τέρας",icon:"🐉",level:12,hp:230,attack:28,defense:13,xp:210,gold:100,loot:"Κλίμακα αρχαίου θηρίου"},
  chieftain:{name:"Ο Μεγάλος Αρχηγός",kind:"Τελικός αρχηγός",icon:"♜",level:15,hp:340,attack:34,defense:18,xp:500,gold:250,loot:"Στέμμα του Αρχηγού"}
};
const LOCATIONS = {
  "dwarf-home":{name:"Οικισμός Νάνων",desc:"Πέτρινα εργαστήρια, οπλοποιοί και οι αίθουσες των παλαιών πολεμιστών.",icon:"⛏"},
  "elf-home":{name:"Οικισμός Ξωτικών",desc:"Ξύλινοι πύργοι μέσα στα δέντρα και μονοπάτια που χάνονται στο δάσος.",icon:"🌿"},
  "human-home":{name:"Οικισμός Ανθρώπων",desc:"Μια πολυσύχναστη πόλη με βιβλιοθήκες, τεχνίτες και σχολές μαγείας.",icon:"🏛"},
  "orc-home":{name:"Οικισμός Ορκ",desc:"Ένα οχυρό σφυρηλατημένο στη φωτιά, όπου η δύναμη κερδίζει τον σεβασμό.",icon:"🔥"},
  "shadow-wood":{name:"Σκιερό Δάσος",desc:"Τα δέντρα κρύβουν ίχνη από αγέλες και παλιές διαδρομές.",icon:"🌲"},
  "rock-pass":{name:"Πέρασμα των Βράχων",desc:"Ένα στενό πέρασμα ανάμεσα σε απόκρημνους βράχους.",icon:"⛰"},
  "mist-marsh":{name:"Έλος της Ομίχλης",desc:"Ακίνητα νερά και ψίθυροι που δεν έχουν ανθρώπινη προέλευση.",icon:"🌫"},
  "watchtower":{name:"Παλιός Πύργος",desc:"Ένα οχυρωμένο σημείο που ελέγχει τις βόρειες διαδρομές.",icon:"♜"},
  "ancient-vale":{name:"Αρχαία Κοιλάδα",desc:"Ερείπια ενός πολιτισμού που προϋπήρχε των τεσσάρων βασιλείων.",icon:"🐉"},
  "great-castle":{name:"Κεντρικό Κάστρο",desc:"Η έδρα του Μεγάλου Αρχηγού και το κέντρο της σύγκρουσης.",icon:"🏰"},
  "whispering-grove":{name:"Άλσος των Ψιθύρων",desc:"Ένα κρυφό άλσος γεμάτο παλιά σημάδια και ανεξήγητα φαινόμενα.",icon:"✧"},
  "forgotten-shrine":{name:"Ξεχασμένο Ιερό",desc:"Ένα εγκαταλειμμένο ιερό. Κανείς δεν θυμάται σε ποια θεότητα ήταν αφιερωμένο.",icon:"⌖"},
  "old-market":{name:"Παλιό Παζάρι",desc:"Έμποροι, ταξιδιώτες και σπάνια αγαθά περνούν από εδώ.",icon:"⚒"}
};
const QUESTS = [
  {id:"first-steps",title:"Τα πρώτα βήματα",desc:"Εξερεύνησε δύο διαφορετικές τοποθεσίες.",goal:2,type:"explore",reward:{xp:35,gold:20}},
  {id:"threat-nearby",title:"Απειλή στα σύνορα",desc:"Νίκησε δύο τέρατα που απειλούν τις διαδρομές.",goal:2,type:"kills",reward:{xp:60,gold:35}},
  {id:"old-relic",title:"Ίχνη του παρελθόντος",desc:"Βρες ένα κρυμμένο εύρημα κατά την εξερεύνηση.",goal:1,type:"relic",reward:{xp:80,gold:50}}
];
const EVENTS = [
  {title:"Ομίχλη πάνω από τα έλη",kind:"Παγκόσμιο φαινόμενο",status:"Σχεδιασμένο",desc:"Η ομίχλη ενισχύει τα πλάσματα του έλους."},
  {title:"Η Συνέλευση των Φυλών",kind:"Κοινωνικό γεγονός",status:"Μελλοντικό",desc:"Οι τέσσερις λαοί συγκεντρώνονται για να αποφασίσουν τη στάση τους."},
  {title:"Η Πολιορκία του Κάστρου",kind:"Παγκόσμια σύγκρουση",status:"Μελλοντικό",desc:"Μια κοινή απειλή θα απαιτήσει τη συνεργασία πολλών ηρώων."}
];
let state = loadState();
let selectedEnemyId = null;
let currentLocation = state.location || null;
let lastFocus = null;

function freshState(){
  return {hero:null,location:null,energy:PROTOTYPE_RULES.maxEnergy,energyAt:Date.now(),explored:[],kills:[],inventory:[],equipment:{weapon:null,armor:null},activeSkills:[],acceptedQuests:[],completedQuests:[],questProgress:{explore:0,kills:0,relic:0},discoveries:[],gold:35,log:[],createdAt:Date.now()};
}
function loadState(){
  try { const saved=JSON.parse(localStorage.getItem(SAVE_KEY)); return saved && saved.version===1 ? Object.assign(freshState(),saved) : freshState(); }
  catch(e){ return freshState(); }
}
function save(){ state.energyAt=state.energyAt||Date.now(); localStorage.setItem(SAVE_KEY,JSON.stringify(Object.assign({version:1},state))); updateHud(); }
function hero(){return state.hero;}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function openCard(html){
  lastFocus=document.activeElement; document.getElementById("modal-content").innerHTML=html;
  const back=document.getElementById("modal-backdrop"); back.hidden=false; document.getElementById("close-modal").focus();
}
function closeCard(){document.getElementById("modal-backdrop").hidden=true;selectedEnemyId=null;if(lastFocus&&lastFocus.focus)lastFocus.focus();}
function button(label,action,secondary){return '<button type="button" class="action-button '+(secondary?'secondary':'')+'" data-action="'+action+'">'+label+'</button>';}
function title(kicker,name,sub){return '<div class="eyebrow">'+kicker+'</div><h2 class="card-title" id="modal-title">'+name+'</h2>'+(sub?'<p class="card-subtitle">'+sub+'</p>':'');}
function tile(label,value){return '<div class="info-tile"><span>'+label+'</span><strong>'+value+'</strong></div>';}
function currentRace(){return hero()&&RACES[hero().race];}
function currentMaxHp(){return hero()?hero().maxHp:100;}
function regenEnergy(){
  if(!hero())return;
  const now=Date.now(), elapsed=Math.floor((now-(state.energyAt||now))/(PROTOTYPE_RULES.energyRegenMinutes*60000));
  if(elapsed>0){state.energy=Math.min(PROTOTYPE_RULES.maxEnergy,state.energy+elapsed);state.energyAt=(state.energyAt||now)+elapsed*PROTOTYPE_RULES.energyRegenMinutes*60000;save();}
}
function updateHud(){
  const h=hero(),r=currentRace();
  document.getElementById("rail-name").textContent=h?h.name:"Νέος ταξιδιώτης";
  document.getElementById("rail-class").textContent=h?(r.name+" · "+r.className):"Δημιούργησε ήρωα";
  const railAvatar=document.getElementById("rail-avatar");railAvatar.className="portrait-art portrait-"+(h?h.race:"human");railAvatar.setAttribute("aria-label","Πορτρέτο "+(r?r.name:"ήρωα"));
  document.getElementById("rail-hp").textContent=h?(h.hp+" / "+h.maxHp):"—";
  document.getElementById("rail-energy").textContent=h?(state.energy+" / "+PROTOTYPE_RULES.maxEnergy):"—";
  document.getElementById("rail-gold").textContent=h?(state.gold+" χρυσ."):"—";
  document.getElementById("rail-hp-meter").style.width=h?(100*h.hp/h.maxHp)+"%":"0%";
  document.getElementById("rail-energy-meter").style.width=h?(100*state.energy/PROTOTYPE_RULES.maxEnergy)+"%":"0%";
  document.getElementById("current-location").textContent=currentLocation&&LOCATIONS[currentLocation]?LOCATIONS[currentLocation].name:"Επίλεξε αφετηρία";
}
function travelTo(id){
  if(!LOCATIONS[id])return; currentLocation=id;state.location=id;
  document.querySelectorAll(".map-point").forEach(p=>p.classList.toggle("is-current",p.dataset.location===id));
  const target=document.querySelector('.map-point[data-location="'+id+'"]'),map=document.querySelector(".map-markers"),token=document.getElementById("traveler-token");
  if(target&&map&&token){const a=target.getBoundingClientRect(),b=map.getBoundingClientRect();token.style.left=(a.left-b.left+a.width/2+28)+"px";token.style.top=(a.top-b.top+a.height/2)+"px";token.hidden=false;}
  updateHud();save();
}
function createHero(raceId){
  const r=RACES[raceId];if(!r)return;
  const name=(document.getElementById("hero-name-input")?.value||"Ταξιδιώτης").trim().slice(0,20)||"Ταξιδιώτης";
  state.hero={name:name,race:raceId,className:r.className,level:1,xp:0,hp:r.hp,maxHp:r.hp,attack:r.attack,defense:r.defense,titles:[]};
  state.activeSkills=r.skills.slice(0,3);state.energy=PROTOTYPE_RULES.maxEnergy;state.gold=35;
  state.inventory=[{id:"small-potion",name:"Μικρό φίλτρο",qty:2,type:"consumable",desc:"Αναπληρώνει 35 ζωή."}];
  state.acceptedQuests=["first-steps","threat-nearby","old-relic"];state.questProgress={explore:0,kills:0,relic:0};
  travelTo(r.home);save();showProfile();
}
function showCreate(){
  const cards=Object.keys(RACES).map(id=>{const r=RACES[id];return '<button class="race-choice" type="button" data-race="'+id+'"><span class="race-choice-portrait portrait-art portrait-'+id+'" aria-hidden="true"></span><span><b>'+r.name+'</b><small>'+r.className+'</small><em>'+r.role+'</em></span></button>';}).join("");
  openCard(title("ΔΗΜΙΟΥΡΓΙΑ ΧΑΡΑΚΤΗΡΑ","Ξεκίνα το ταξίδι σου","Η φυλή καθορίζει υποχρεωτικά τη βασική σου κλάση.")+'<label class="field-label" for="hero-name-input">Όνομα ήρωα</label><input id="hero-name-input" class="game-input" maxlength="20" placeholder="Δώσε όνομα στον ήρωά σου"><div class="race-choice-grid">'+cards+'</div><p class="small-note">Η πρόοδος αποθηκεύεται σε αυτή τη συσκευή. Μπορείς να αλλάξεις φυλή μόνο ξεκινώντας νέο παιχνίδι.</p>');
}
function showProfile(){
  if(!hero())return showCreate();const h=hero(),r=currentRace(),next=PROTOTYPE_RULES.xpPerLevel*h.level;
  openCard(title("ΠΡΟΦΙΛ ΗΡΩΑ",escapeHtml(h.name),r.name+" · "+r.className)+'<div class="profile-heading"><div class="profile-portrait portrait-art portrait-'+h.race+'" role="img" aria-label="Πορτρέτο '+r.name+'"></div><div><strong>Επίπεδο '+h.level+'</strong><small>'+h.xp+' / '+next+' XP</small><div class="meter"><i style="width:'+Math.min(100,h.xp/next*100)+'%"></i></div></div></div><div class="info-grid">'+tile("Ζωή",h.hp+" / "+h.maxHp)+tile("Ενέργεια",state.energy+" / "+PROTOTYPE_RULES.maxEnergy)+tile("Επίθεση",h.attack+(state.equipment.weapon? " + όπλο":""))+tile("Άμυνα",h.defense+(state.equipment.armor? " + πανοπλία":""))+tile("Χρυσός",state.gold)+tile("Τίτλοι",h.titles.length)+'</div><section class="card-section"><h3>Χαρακτηριστικά φυλής</h3><p>'+r.role+'</p></section><section class="card-section"><h3>Ενεργά Skills</h3><p>'+state.activeSkills.map(escapeHtml).join(" · ")+'</p></section><div class="card-actions">'+button("Skills","skills",true)+button("Αντικείμενα","inventory",true)+button("Αποθήκευση","save",true)+button("Νέο παιχνίδι","reset",true)+'</div>');
}
function showRaces(){
  const cards=Object.keys(RACES).map(id=>{const r=RACES[id];return '<article class="race-card"><div class="race-avatar portrait-art portrait-'+id+'" role="img" aria-label="Πορτρέτο '+r.name+'"></div><div class="race-copy"><strong>'+r.name+'</strong><span>Βασική κλάση: '+r.className+'</span><small>'+r.role+'</small></div></article>';}).join("");
  openCard(title("ΟΙ ΛΑΟΙ ΤΟΥ ΚΟΣΜΟΥ","Οι τέσσερις φυλές","Κάθε φυλή έχει υποχρεωτική βασική κλάση.")+'<div class="race-grid">'+cards+'</div>');
}
function showSkills(){
  if(!hero())return showCreate();const r=currentRace(),all=r.skills;
  const list=all.map((n,index)=>{const s=SKILLS[n],on=state.activeSkills.includes(n);return '<label class="skill-row"><i class="skill-art skill-art-'+(index%6)+'" aria-hidden="true"></i><input type="checkbox" data-skill="'+escapeHtml(n)+'" '+(on?'checked':'')+'><span><b>'+n+'</b><small>'+s.desc+'</small></span><strong>Ισχύς '+s.power+'</strong></label>';}).join("");
  openCard(title("ΙΚΑΝΟΤΗΤΕΣ","Skills","Επίλεξε έως 5 ενεργά Skills. Η ισχυρότερη διαθέσιμη επίθεση χρησιμοποιείται αυτόματα.")+'<p class="small-note">Ενεργά: '+state.activeSkills.length+' / 5</p><div class="skill-list">'+list+'</div><div class="card-actions">'+button("Κλείσιμο","close",true)+'</div>');
}
function showInventory(){
  if(!hero())return showCreate();
  const items=state.inventory.length?state.inventory.map((it,i)=>'<div class="inventory-row"><span class="item-icon item-art '+(it.type==="consumable"?"item-art-potion":"item-art-sword")+'" aria-hidden="true"></span><span><b>'+escapeHtml(it.name)+'</b><small>'+escapeHtml(it.desc||"")+'</small></span><strong>×'+it.qty+'</strong>'+(it.type==="consumable"?'<button data-use-item="'+i+'" class="mini-button">Χρήση</button>':'')+'</div>').join(""):'<p class="empty-state">Το σακίδιό σου είναι άδειο.</p>';
  openCard(title("ΕΞΟΠΛΙΣΜΟΣ","Αντικείμενα","Τα αντικείμενα και τα λάφυρα που έχεις συλλέξει.")+'<div class="info-grid">'+tile("Όπλο",state.equipment.weapon||"Βασικό")+tile("Πανοπλία",state.equipment.armor||"Βασική")+'</div><div class="inventory-list">'+items+'</div><div class="card-actions">'+button("Κατάστημα","shop",true)+button("Κλείσιμο","close",true)+'</div>');
}
function showShop(){
  openCard(title("ΠΑΛΙΟ ΠΑΖΑΡΙ","Έμπορος","Αγορές με χρυσό. Οι τιμές είναι προσωρινές τιμές δοκιμών.")+'<div class="shop-row"><span><b>Μικρό φίλτρο</b><small>Αναπληρώνει 35 ζωή.</small></span><strong>12 χρυσ.</strong>'+button("Αγορά","buy-potion",true)+'</div><div class="shop-row"><span><b>Σιδερένιο ξίφος</b><small>Μόνιμη ενίσχυση επίθεσης +4.</small></span><strong>55 χρυσ.</strong>'+button("Αγορά","buy-sword",true)+'</div><div class="shop-row"><span><b>Δερμάτινη πανοπλία</b><small>Μόνιμη ενίσχυση άμυνας +3.</small></span><strong>45 χρυσ.</strong>'+button("Αγορά","buy-armor",true)+'</div><p class="small-note">Χρυσός: '+state.gold+'</p>');
}
function showQuests(){
  if(!hero())return showCreate();
  const rows=QUESTS.map(q=>{const accepted=state.acceptedQuests.includes(q.id),done=state.completedQuests.includes(q.id),progress=state.questProgress[q.type]||0;return '<article class="quest-row"><div><b>'+q.title+'</b><small>'+q.desc+'</small><small>Πρόοδος: '+Math.min(q.goal,progress)+' / '+q.goal+'</small><small>Ανταμοιβή: '+q.reward.xp+' XP · '+q.reward.gold+' χρυσ.</small></div><strong>'+ (done?"Ολοκληρώθηκε":accepted?"Ενεργή":"Διαθέσιμη")+'</strong>'+(accepted&&!done&&progress>=q.goal?'<button class="mini-button" data-claim-quest="'+q.id+'">Παραλαβή</button>':'')+'</article>';}).join("");
  openCard(title("ΤΟ ΗΜΕΡΟΛΟΓΙΟ ΣΟΥ","Αποστολές","Οι αποστολές προχωρούν καθώς εξερευνάς και πολεμάς.")+rows);
}
function showCodex(){
  openCard(title("ΧΡΟΝΙΚΟ ΤΟΥ ΚΟΣΜΟΥ","Χρονικό","Καταγεγραμμένες ανακαλύψεις και η πορεία σου.")+'<div class="info-grid">'+tile("Τοποθεσίες",state.explored.length)+tile("Νίκες",state.kills.length)+tile("Ανακαλύψεις",state.discoveries.length)+tile("Επίπεδο",hero()?hero().level:"—")+'</div><div class="card-section"><h3>Καταγραφές</h3><p>'+(state.log.length?state.log.slice(-8).reverse().map(escapeHtml).join("<br>"):"Δεν έχεις ακόμη καταγραφές.")+'</p></div>');
}
function showTeam(){
  openCard(title("ΣΥΝΤΡΟΦΟΙ","Ομάδα","Συνεργασία πολλών παικτών — προεπισκόπηση.")+'<div class="result-status">Το online multiplayer δεν είναι ακόμη ενεργό.</div><section class="card-section"><h3>Κλειδωμένοι κανόνες ομάδας</h3><p>Σε ομαδική επίθεση συμμετέχουν όλα τα μέλη, ακόμη και όταν είναι εκτός σύνδεσης. Η ζημιά υπολογίζεται ξεχωριστά για κάθε μέλος και αθροίζεται στην κοινή ζωή του εχθρού.</p></section><section class="card-section"><h3>Κοινή εξερεύνηση</h3><p>Όλα τα μέλη παίρνουν τη βασική ανταμοιβή. Ο παίκτης που ενεργοποίησε την ανακάλυψη παίρνει επιπλέον XP, νομίσματα, τίτλο Πρώτου Ανακαλύπτη και ειδικό μπόνους. Η τοποθεσία αποκαλύπτεται σε όλους.</p></section><p class="small-note">Για πραγματικές προσκλήσεις, συγχρονισμό και κοινές μάχες απαιτείται server-authoritative backend. Δεν δημιουργούνται ψεύτικα online μέλη.</p>');
}
function showEvents(){
  const rows=EVENTS.map(e=>'<article class="event-row"><span class="event-glyph">✧</span><div><b>'+e.title+'</b><small>'+e.kind+' · '+e.status+'</small><p>'+e.desc+'</p></div></article>').join("");
  openCard(title("ΗΜΕΡΟΛΟΓΙΟ ΚΟΣΜΟΥ","Γεγονότα","Σχεδιασμένα παγκόσμια γεγονότα — δεν έχουν ενεργοποιηθεί ακόμη.")+rows+'<p class="small-note">Ο κόσμος προορίζεται να αποκτήσει γεγονότα που ενεργοποιούνται από συνδυασμούς συνθηκών και επηρεάζουν μόνιμα τις περιοχές.</p>');
}
function showEnemy(id){
  const e=ENEMIES[id];if(!e)return;selectedEnemyId=id;
  if(state.kills.includes(id)&&id!=="chieftain"){openCard(title(e.kind.toUpperCase(),e.name,"Η απειλή έχει ήδη αντιμετωπιστεί.")+'<div class="result-status">Νικημένος αντίπαλος</div>'+button("Κλείσιμο","close",true));return;}
  const difficulty=e.level<=3?"Εύκολη":e.level<=6?"Μέτρια":e.level<=10?"Δύσκολη":"Εξαιρετικά δύσκολη";
  openCard(title(e.kind.toUpperCase(),e.name,"Εντοπίστηκε στην περιοχή: "+LOCATIONS[state.location]?.name)+'<div class="enemy-art enemy-art-'+id+'"><span class="enemy-portrait enemy-portrait-'+id+'" role="img" aria-label="'+e.name+'"></span></div><div class="info-grid">'+tile("Επίπεδο",e.level)+tile("Δυσκολία",difficulty)+tile("Ζωή",e.hp)+tile("Επίθεση",e.attack)+tile("Άμυνα",e.defense)+tile("Τύπος",e.kind)+'</div><section class="card-section"><h3>Πιθανές ανταμοιβές</h3><p>'+e.xp+' XP · '+e.gold+' χρυσός</p></section><section class="card-section"><h3>Πιθανά λάφυρα</h3><p>'+e.loot+'</p></section><p class="small-note">Η μάχη καταναλώνει '+PROTOTYPE_RULES.battleCost+' ενέργεια. Οι αριθμοί αποτελούν προσωρινή ισορροπία πρωτοτύπου.</p><div class="card-actions">'+button("Έναρξη μάχης","battle",false)+button("Κλείσιμο","close",true)+'</div>');
}
function battle(){
  if(!hero())return showCreate();const e=ENEMIES[selectedEnemyId];if(!e)return;
  regenEnergy();if(state.energy<PROTOTYPE_RULES.battleCost){openCard(title("ΑΝΕΠΑΡΚΗΣ ΕΝΕΡΓΕΙΑ","Χρειάζεσαι ξεκούραση","Απαιτούνται "+PROTOTYPE_RULES.battleCost+" μονάδες ενέργειας."));return;}
  state.energy-=PROTOTYPE_RULES.battleCost;
  const h=hero(),active=state.activeSkills.filter(n=>SKILLS[n]),skill=active.sort((a,b)=>SKILLS[b].power-SKILLS[a].power)[0],weaponBonus=state.equipment.weapon?4:0,armorBonus=state.equipment.armor?3:0;
  let enemyHp=e.hp,playerHp=h.hp,rounds=0,totalDamage=0,enemyDamage=0;
  while(enemyHp>0&&playerHp>0&&rounds<12){
    rounds++;const attack=h.attack+weaponBonus+(skill?SKILLS[skill].power:8)+Math.floor(Math.random()*7);
    const dealt=Math.max(3,attack-e.defense);enemyHp-=dealt;totalDamage+=dealt;if(enemyHp<=0)break;
    const incoming=Math.max(2,e.attack+Math.floor(Math.random()*5)-h.defense-armorBonus);playerHp-=incoming;enemyDamage+=incoming;
  }
  h.hp=Math.max(0,playerHp);
  let result="",reward="",loot="";
  if(enemyHp<=0){
    state.kills.push(selectedEnemyId);h.xp+=e.xp;state.gold+=e.gold;reward=e.xp+" XP και "+e.gold+" χρυσός";
    if(Math.random()<0.68){state.inventory.push({id:"loot-"+Date.now(),name:e.loot,qty:1,type:"material",desc:"Λάφυρο από "+e.name});loot="Βρέθηκε: "+e.loot;}
    state.questProgress.kills++;result="ΝΙΚΗ";state.log.push("Νίκησες: "+e.name+". Κέρδισες "+reward+".");levelUp();
  }else{
    result="ΗΤΤΑ";h.hp=Math.max(1,Math.floor(h.maxHp*.25));state.log.push("Υποχώρησες από τη μάχη με: "+e.name+".");
  }
  save();
  openCard(title("ΑΠΟΤΕΛΕΣΜΑ ΜΑΧΗΣ",result,e.name)+'<div class="enemy-art enemy-art-'+selectedEnemyId+'"><span class="enemy-portrait enemy-portrait-'+selectedEnemyId+'" role="img" aria-label="'+e.name+'"></span></div><div class="result-status '+(enemyHp<=0?"success":"danger")+'">'+(enemyHp<=0?"Ο αντίπαλος ηττήθηκε.":"Ο ήρωας υποχώρησε.")+'</div><div class="info-grid">'+tile("Γύροι",rounds)+tile("Ζημιά ήρωα",totalDamage)+tile("Ζημιά που δέχτηκες",enemyDamage)+tile("Ζωή που απομένει",h.hp+" / "+h.maxHp)+'</div><section class="card-section"><h3>Επίθεση</h3><p>'+(skill?skill:"Βασική επίθεση")+' · '+totalDamage+' συνολική ζημιά</p></section><section class="card-section"><h3>Ανταμοιβή</h3><p>'+(reward||"Δεν κέρδισες ανταμοιβή.")+'</p><p>'+loot+'</p></section><div class="card-actions">'+button("Συνέχεια","close",true)+button("Προφίλ","profile",true)+'</div>');
}
function levelUp(){const h=hero();while(h.xp>=h.level*PROTOTYPE_RULES.xpPerLevel){h.xp-=h.level*PROTOTYPE_RULES.xpPerLevel;h.level++;h.maxHp+=8;h.hp=h.maxHp;h.attack+=2;h.defense+=1;state.log.push("Ανέβηκες στο επίπεδο "+h.level+".");}}
function explore(){
  if(!hero())return showCreate();regenEnergy();if(state.energy<PROTOTYPE_RULES.exploreCost){openCard(title("ΑΝΕΠΑΡΚΗΣ ΕΝΕΡΓΕΙΑ","Χρειάζεσαι ξεκούραση","Απαιτούνται "+PROTOTYPE_RULES.exploreCost+" μονάδες ενέργειας."));return;}
  state.energy-=PROTOTYPE_RULES.exploreCost;const place=state.location||"whispering-grove";const events=[
    {name:"Κρυμμένο σεντούκι",desc:"Ανάμεσα στις πέτρες βρίσκεις ένα παλιό σεντούκι.",run:()=>{const n=12+Math.floor(Math.random()*20);state.gold+=n;return "Βρήκες "+n+" χρυσά νομίσματα.";}},
    {name:"Ενέδρα",desc:"Μια εχθρική παρουσία σε αιφνιδιάζει.",run:()=>{const d=6+Math.floor(Math.random()*12);hero().hp=Math.max(1,hero().hp-d);return "Δέχτηκες "+d+" ζημιά, αλλά κατάφερες να ξεφύγεις.";}},
    {name:"Παλαιός ταξιδιώτης",desc:"Ένας ταξιδιώτης μοιράζεται μαζί σου μια ιστορία.",run:()=>{state.gold+=8;return "Ο ταξιδιώτης σου προσφέρει 8 χρυσά για τις υπηρεσίες σου.";}},
    {name:"Μυστικό πέρασμα",desc:"Ανακαλύπτεις μια κρυφή διαδρομή που δεν υπάρχει στους χάρτες.",run:()=>{state.discoveries.push("Μυστικό πέρασμα — "+LOCATIONS[place].name);state.questProgress.relic++;return "Η ανακάλυψη καταγράφηκε στο Χρονικό.";}},
    {name:"Παγίδα",desc:"Ένα παλιό μηχανικό σύστημα ενεργοποιείται.",run:()=>{const d=4+Math.floor(Math.random()*8);hero().hp=Math.max(1,hero().hp-d);return "Η παγίδα σου προκαλεί "+d+" ζημιά.";}},
    {name:"Ήσυχη διαδρομή",desc:"Δεν συναντάς κίνδυνο, αλλά μαθαίνεις καλύτερα την περιοχή.",run:()=>{state.gold+=4;return "Κέρδισες 4 χρυσά από ένα ξεχασμένο πουγκί.";}},
    {name:"Γρίφος της Πέτρας",type:"puzzle",desc:"Μια αρχαία επιγραφή ζητά να λύσεις έναν γρίφο."},
    {name:"Ίχνη τέρατος",type:"monster",desc:"Φρέσκα ίχνη οδηγούν σε μια εχθρική παρουσία."}
  ];
  const ev=events[Math.floor(Math.random()*events.length)];
  if(!state.explored.includes(place)){state.explored.push(place);state.questProgress.explore++;}
  state.log.push("Εξερεύνηση: "+ev.name+" — "+LOCATIONS[place].name+".");
  if(ev.type==="puzzle"){save();openCard(title("ΓΡΙΦΟΣ",ev.name,LOCATIONS[place].name)+'<div class="location-art">⌖</div><section class="card-section"><p>«Τι μεγαλώνει όσο περισσότερο αφαιρείς από αυτό;»</p></section><div class="card-actions"><button class="action-button secondary" data-answer="flame">Η φωτιά</button><button class="action-button" data-answer="hole">Η τρύπα</button><button class="action-button secondary" data-answer="shadow">Η σκιά</button></div>');return;}
  if(ev.type==="monster"){save();openCard(title("ΕΝΕΔΡΑ",ev.name,LOCATIONS[place].name)+'<div class="enemy-art enemy-art-wolf"><span class="enemy-portrait enemy-portrait-wolf" role="img" aria-label="Λύκος των Σκιών"></span></div><section class="card-section"><p>'+ev.desc+'</p></section><div class="card-actions"><button class="action-button" data-action="encounter-wolf">Αντιμετώπισε το τέρας</button><button class="action-button secondary" data-action="close">Υποχώρηση</button></div>');return;}
  const out=ev.run();save();
  openCard(title("ΕΞΕΡΕΥΝΗΣΗ",ev.name,LOCATIONS[place].name)+'<div class="location-art">'+(ev.name==="Ενέδρα"?"⚔":"✧")+'</div><section class="card-section"><p>'+ev.desc+'</p></section><div class="result-status">'+out+'</div><div class="card-actions">'+button("Συνέχεια","close",true)+button("Νέα εξερεύνηση","explore",false)+'</div>');
}
function showLocation(id){
  if(!LOCATIONS[id])return;travelTo(id);const l=LOCATIONS[id],known=state.explored.includes(id);
  openCard(title("ΤΟΠΟΘΕΣΙΑ",l.name,l.desc)+'<div class="location-art">'+l.icon+'</div><div class="info-grid">'+tile("Κατάσταση",known?"Εξερευνημένη":"Άγνωστη")+tile("Μετακίνηση","Δωρεάν")+'</div><section class="card-section"><h3>Τι μπορείς να κάνεις</h3><p>Εξερεύνηση, αναζήτηση μυστικών, συναντήσεις και ανακάλυψη θησαυρών.</p></section><div class="card-actions">'+button("Εξερεύνηση","explore",false)+(id==="old-market"?button("Κατάστημα","shop",true):"")+button("Κλείσιμο","close",true)+'</div>');
}
function useItem(index){
  const it=state.inventory[index];if(!it||!hero())return;if(it.type==="consumable"){if(hero().hp>=hero().maxHp){notify("Η ζωή σου είναι ήδη πλήρης.");return;}hero().hp=Math.min(hero().maxHp,hero().hp+PROTOTYPE_RULES.potionHeal);it.qty--;if(it.qty<=0)state.inventory.splice(index,1);state.log.push("Χρησιμοποίησες μικρό φίλτρο.");save();showInventory();}
}
function buy(item){
  const costs={"potion":PROTOTYPE_RULES.potionCost,"sword":55,"armor":45},cost=costs[item];if(state.gold<cost){notify("Δεν έχεις αρκετό χρυσό.");return;}
  if(item==="potion")state.inventory.push({id:"potion-"+Date.now(),name:"Μικρό φίλτρο",qty:1,type:"consumable",desc:"Αναπληρώνει 35 ζωή."});
  if(item==="sword"){if(state.equipment.weapon){notify("Έχεις ήδη αγοράσει το σιδερένιο ξίφος.");return;}state.equipment.weapon="Σιδερένιο ξίφος";hero().attack+=4;}
  if(item==="armor"){if(state.equipment.armor){notify("Έχεις ήδη αγοράσει την πανοπλία.");return;}state.equipment.armor="Δερμάτινη πανοπλία";hero().defense+=3;}
  state.gold-=cost;save();showShop();
}
function claimQuest(id){
  const q=QUESTS.find(x=>x.id===id);if(!q||state.completedQuests.includes(id)||!state.acceptedQuests.includes(id)||(state.questProgress[q.type]||0)<q.goal)return;
  state.completedQuests.push(id);hero().xp+=q.reward.xp;state.gold+=q.reward.gold;levelUp();state.log.push("Ολοκλήρωσες την αποστολή: "+q.title+".");save();showQuests();
}
function notify(message){openCard(title("ΕΝΗΜΕΡΩΣΗ",message,""));}

document.addEventListener("click",e=>{
  const answer=e.target.closest("[data-answer]");if(answer){if(answer.dataset.answer==="hole"){state.gold+=18;hero().xp+=20;levelUp();state.log.push("Έλυσες τον Γρίφο της Πέτρας.");save();openCard(title("ΣΩΣΤΗ ΑΠΑΝΤΗΣΗ","Το μυστικό αποκαλύφθηκε","Κέρδισες 20 XP και 18 χρυσά."));}else{state.log.push("Δεν έλυσες τον Γρίφο της Πέτρας.");save();openCard(title("ΛΑΘΟΣ ΑΠΑΝΤΗΣΗ","Η επιγραφή σιωπά","Δεν υπήρξε ποινή. Μπορείς να συνεχίσεις την εξερεύνηση."));}return;}

  const race=e.target.closest("[data-race]");if(race){createHero(race.dataset.race);return;}
  const action=e.target.closest("[data-action]");if(action){const a=action.dataset.action;({close:closeCard,profile:showProfile,skills:showSkills,inventory:showInventory,quests:showQuests,codex:showCodex,shop:showShop,explore:explore,battle:battle,"encounter-wolf":()=>{selectedEnemyId="wolf";showEnemy("wolf");},save:()=>{save();notify("Η πρόοδός σου αποθηκεύτηκε σε αυτή τη συσκευή.");},reset:()=>{if(confirm("Να διαγραφεί η τοπική πρόοδος και να ξεκινήσει νέο παιχνίδι;")){localStorage.removeItem(SAVE_KEY);state=freshState();showCreate();updateHud();}}, "buy-potion":()=>buy("potion"),"buy-sword":()=>buy("sword"),"buy-armor":()=>buy("armor")})[a]?.();return;}
  const item=e.target.closest("[data-use-item]");if(item){useItem(Number(item.dataset.useItem));return;}
  const claim=e.target.closest("[data-claim-quest]");if(claim){claimQuest(claim.dataset.claimQuest);return;}
});
document.addEventListener("change",e=>{
  if(e.target.matches("[data-skill]")){const name=e.target.dataset.skill;if(e.target.checked){if(state.activeSkills.length>=5){e.target.checked=false;notify("Μπορείς να έχεις έως 5 ενεργά Skills.");return;}if(!state.activeSkills.includes(name))state.activeSkills.push(name);}else state.activeSkills=state.activeSkills.filter(x=>x!==name);save();showSkills();}
});
document.querySelectorAll(".map-point").forEach(point=>point.addEventListener("click",()=>{
  const id=point.dataset.location;travelTo(id);
  if(point.dataset.enemy)showEnemy(point.dataset.enemy);else showLocation(id);
}));
document.querySelectorAll("[data-panel]").forEach(b=>b.addEventListener("click",()=>({skills:showSkills,inventory:showInventory,quests:showQuests,codex:showCodex})[b.dataset.panel]()));
document.getElementById("open-profile").addEventListener("click",showProfile);
document.getElementById("open-team").addEventListener("click",showTeam);
document.getElementById("open-races").addEventListener("click",showRaces);
document.getElementById("open-events").addEventListener("click",showEvents);
document.getElementById("close-modal").addEventListener("click",closeCard);
document.getElementById("modal-backdrop").addEventListener("click",e=>{if(e.target.id==="modal-backdrop")closeCard();});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!document.getElementById("modal-backdrop").hidden)closeCard();});
window.addEventListener("resize",()=>{if(currentLocation)travelTo(currentLocation);});
regenEnergy();updateHud();
if(hero()){if(state.location)travelTo(state.location);else travelTo(currentRace().home);}else showCreate();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload());
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js', { updateViaCache: 'none' })
      .then(registration => registration.update())
      .catch(() => {});
  });
}
