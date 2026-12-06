/* Moteur de la page : accès par code, parcours, sauvegarde locale, partage, mise en commun. */
(function () {
 const D = window.DONNEES;
 const CLE = "van2028:v1";
 const $ = (s, r) => (r || document).querySelector(s);
 const app = $("#app");

 /* ---------- état ---------- */
 let etat = charger();
 function charger() {
  try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; }
 }
 function sauver() { localStorage.setItem(CLE, JSON.stringify(etat)); }
 function initEtat(profil) {
  etat = { profil, reponses: {}, horodatage: {}, terminees: {}, vetos: {}, resolutions: {}, jauges: {}, partenaire: null, cree: new Date().toISOString() };
  sauver();
 }
 const moi = () => etat.profil;
 const autre = () => D.profils[moi()].autre;
 const prenom = (p) => D.profils[p].prenom;

 /* ---------- utilitaires ---------- */
 function h(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
 function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
 function photo(id) { const p = D.photos[id]; return p ? p.url : ""; }
 function txt(obj, defaut) { if (obj == null) return defaut || ""; if (typeof obj === "string") return obj; return obj[moi()] || obj.lisa || obj.manu || defaut || ""; }
 async function sha256(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
 }
 function scrollHaut() { window.scrollTo({ top: 0, behavior: "instant" }); }
 function vibre() { if (navigator.vibrate) navigator.vibrate(12); }

 /* ---------- navigation ---------- */
 const routes = {};
 let route = { nom: "accueil" };
 function aller(nom, params) { route = Object.assign({ nom }, params || {}); rendre(); }
 function rendre() {
  if (!etat.profil) { routes.acces(); return; }
  (routes[route.nom] || routes.accueil)(route);
  scrollHaut();
 }

 /* ---------- écran d'accès ---------- */
 routes.acces = function () {
  app.innerHTML = "";
  const ecran = h(`<section class="ecran acces">
   <div class="hero" style="background-image:url('${photo("algarve")}')">
    <div class="hero-txt"><h1>Notre année en van</h1><p>Europe, janvier 2028. Manu, Lisa, Harry et Billy.</p></div>
   </div>
   <div class="carte">
    <h2>Entre ton code à 6 chiffres</h2>
    <p class="mute">Tu l'as reçu par e-mail. Il te reconnaît (Manu ou Lisa) et s'enregistre sur ce téléphone : tu ne le retaperas plus.</p>
    <form class="code-form" autocomplete="off">
     <input class="code" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="······" aria-label="Code à 6 chiffres" autofocus>
     <button class="btn primaire" type="submit">Entrer</button>
    </form>
    <p class="erreur" hidden>Ce code n'ouvre rien. Vérifie l'e-mail, ou demande un nouveau code.</p>
   </div>
  </section>`);
  const form = $("form", ecran), inp = $("input", ecran), err = $(".erreur", ecran);
  form.addEventListener("submit", async (e) => {
   e.preventDefault();
   const code = inp.value.replace(/\D/g, "");
   if (code.length !== 6) { err.hidden = false; return; }
   const emp = await sha256(D.acces.sel + ":" + code);
   const profil = D.acces.profils[emp];
   if (!profil) { err.hidden = false; inp.select(); return; }
   initEtat(profil); vibre(); aller("accueil");
  });
  app.appendChild(ecran);
 };

 /* ---------- accueil ---------- */
 function progression(sec) {
  const s = D.sections[sec];
  const qs = s.questions.filter(q => visible(q));
  const faites = qs.filter(q => repondu(q)).length;
  return { faites, total: qs.length, pct: qs.length ? Math.round(100 * faites / qs.length) : 0 };
 }
 function visible(qid) { const q = D.questions[qid]; return !q.profils || q.profils.includes(moi()); }
 function repondu(qid) {
  const q = D.questions[qid]; const r = etat.reponses[qid];
  if (q.type === "info") return !!r;
  if (r == null) return false;
  if (q.type === "multi" || q.type === "choix") return Array.isArray(r) ? r.length > 0 : (typeof r === "string" && r.length > 0);
  if (q.type === "swipe") return r && Object.keys(r).length >= q.cartes.length;
  if (q.type === "jauge") return r && typeof r.valeur === "number";
  if (typeof r === "string") return r.trim().length > 0;
  return true;
 }
 function progressionGlobale() {
  let f = 0, t = 0;
  for (const sec of D.parcours[moi()]) { const p = progression(sec); f += p.faites; t += p.total; }
  return { faites: f, total: t, pct: t ? Math.round(100 * f / t) : 0 };
 }
 routes.accueil = function () {
  const A = D.accueil[moi()];
  const g = progressionGlobale();
  const toutFini = D.parcours[moi()].every(sec => etat.terminees[sec]);
  app.innerHTML = "";
  const ecran = h(`<section class="ecran accueil">
   <div class="hero" style="background-image:url('${photo(A.photo)}')">
    <div class="hero-txt"><span class="badge">Bonjour ${esc(prenom(moi()))}</span><h1>${esc(A.titre)}</h1></div>
   </div>
   <div class="carte">
    <p>${esc(A.texte)}</p>
    <ul class="garanties">${A.garanties.map(g => `<li>${esc(g)}</li>`).join("")}</ul>
    <p class="mute">${esc(A.duree)}</p>
   </div>
   <div class="carte">
    <div class="ligne"><b>Ton avancement</b><span class="mute">${g.faites} / ${g.total} réponses</span></div>
    <div class="barre"><i style="width:${g.pct}%"></i></div>
    ${toutFini ? `<p class="ok">Tu as tout terminé. Partage tes réponses pour la mise en commun.</p>` : `<p class="mute">Il reste environ ${Math.max(1, Math.round((g.total - g.faites) * 0.7))} minutes.</p>`}
   </div>
   <h2 class="titre-liste">Les sections</h2>
   <div class="sections"></div>
   <div class="carte actions">
    <button class="btn" data-go="commun">Mise en commun</button>
    <button class="btn" data-go="partage">Partager mes réponses</button>
    <button class="btn lien" data-go="credits">Crédits photos et règles</button>
    <button class="btn lien danger" data-action="reset">Changer de profil (efface ce téléphone)</button>
   </div>
  </section>`);
  const liste = $(".sections", ecran);
  D.parcours[moi()].forEach((sec, i) => {
   const s = D.sections[sec]; const p = progression(sec);
   const fini = !!etat.terminees[sec];
   const el = h(`<button class="section ${fini ? "finie" : ""}" style="background-image:url('${photo(s.photo)}')">
    <div class="section-txt">
     <span class="num">${i + 1}</span>
     <b>${esc(s.titre)}</b>
     <span class="mode">${s.mode === "aveugle" ? "À l'aveugle" : "En commun"} · ${p.total} questions</span>
     <div class="barre petite"><i style="width:${p.pct}%"></i></div>
     <span class="etat">${fini ? "Terminée" : p.faites ? "Continuer" : "Commencer"}</span>
    </div></button>`);
   el.addEventListener("click", () => aller("section", { sec }));
   liste.appendChild(el);
  });
  ecran.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => aller(b.dataset.go)));
  $("[data-action=reset]", ecran).addEventListener("click", () => {
   if (confirm("Effacer toutes les réponses enregistrées sur ce téléphone ? Pense à les partager avant.")) { localStorage.removeItem(CLE); etat = {}; rendre(); }
  });
  app.appendChild(ecran);
 };

 /* ---------- section : intro, questions, fin ---------- */
 routes.section = function (r) {
  const s = D.sections[r.sec];
  const qs = s.questions.filter(visible);
  const premiere = qs.findIndex(q => !repondu(q));
  app.innerHTML = "";
  const ecran = h(`<section class="ecran">
   <div class="hero court" style="background-image:url('${photo(s.photo)}')">
    <button class="retour" aria-label="Retour">←</button>
    <div class="hero-txt"><span class="badge">${s.mode === "aveugle" ? "À l'aveugle : caché à " + esc(prenom(autre())) + " jusqu'à la fin" : "En commun : visible par les deux"}</span><h1>${esc(s.titre)}</h1></div>
   </div>
   <div class="carte"><p>${esc(txt(s.intro))}</p>
    <p class="mute">${qs.length} questions, environ ${Math.max(2, Math.round(qs.length * 0.8))} minutes. Tout est sauvegardé à chaque réponse.</p>
    <button class="btn primaire large">${premiere === -1 ? "Relire mes réponses" : premiere === 0 ? "C'est parti" : "Reprendre où j'en étais"}</button>
   </div>
  </section>`);
  $(".retour", ecran).addEventListener("click", () => aller("accueil"));
  $(".btn", ecran).addEventListener("click", () => aller("question", { sec: r.sec, i: premiere === -1 ? 0 : premiere }));
  app.appendChild(ecran);
 };

 routes.question = function (r) {
  const s = D.sections[r.sec];
  const qs = s.questions.filter(visible);
  const i = Math.max(0, Math.min(r.i, qs.length - 1));
  const qid = qs[i]; const q = D.questions[qid];
  app.innerHTML = "";
  const ecran = h(`<section class="ecran question">
   <header class="q-tete">
    <button class="retour" aria-label="Retour">←</button>
    <div class="barre"><i style="width:${Math.round(100 * i / qs.length)}%"></i></div>
    <span class="compte">${i + 1}/${qs.length}</span>
   </header>
   <div class="q-corps">
    <h1>${esc(q.titre)}</h1>
    ${q.aide ? `<div class="pourquoi"><b>Pourquoi on te demande ça</b><p>${esc(txt(q.aide))}</p></div>` : ""}
    <div class="reponse"></div>
    ${q.usage ? `<p class="usage"><b>À quoi ça servira :</b> ${esc(q.usage)}</p>` : ""}
   </div>
   <footer class="q-pied">
    <button class="btn" data-nav="prev" ${i === 0 ? "disabled" : ""}>Précédent</button>
    <button class="btn primaire" data-nav="next">${i === qs.length - 1 ? "Terminer la section" : "Suivant"}</button>
   </footer>
  </section>`);
  const zone = $(".reponse", ecran);
  const suivant = $("[data-nav=next]", ecran);
  const widget = WIDGETS[q.type](q, qid, zone, () => { suivant.disabled = !repondu(qid); });
  suivant.disabled = !repondu(qid) && q.type !== "texte" && q.type !== "info" && q.type !== "nombre" && q.type !== "date";
  $(".retour", ecran).addEventListener("click", () => aller("section", { sec: r.sec }));
  $("[data-nav=prev]", ecran).addEventListener("click", () => aller("question", { sec: r.sec, i: i - 1 }));
  suivant.addEventListener("click", () => {
   if (widget && widget.valider) widget.valider();
   if (q.type === "info") { etat.reponses[qid] = true; sauver(); }
   if (i === qs.length - 1) { terminerSection(r.sec); } else aller("question", { sec: r.sec, i: i + 1 });
  });
  app.appendChild(ecran);
  if (q.type === "info") suivant.disabled = false;
 };

 function noter(qid, valeur) {
  etat.reponses[qid] = valeur; etat.horodatage[qid] = new Date().toISOString(); sauver();
 }
 function terminerSection(sec) {
  const s = D.sections[sec];
  const qs = s.questions.filter(visible);
  const manque = qs.filter(q => !repondu(q) && D.questions[q].type !== "texte" && D.questions[q].type !== "nombre" && D.questions[q].type !== "date");
  if (manque.length) { aller("question", { sec, i: qs.indexOf(manque[0]) }); return; }
  etat.terminees[sec] = new Date().toISOString(); sauver(); vibre();
  aller("fin", { sec });
 }
 routes.fin = function (r) {
  const s = D.sections[r.sec];
  const suite = D.parcours[moi()].find(sec => !etat.terminees[sec]);
  const nb = D.parcours[moi()].filter(sec => etat.terminees[sec]).length;
  app.innerHTML = "";
  const ecran = h(`<section class="ecran fin">
   <div class="hero" style="background-image:url('${photo(s.photo)}')">
    <div class="hero-txt"><span class="badge">Section ${nb} sur ${D.parcours[moi()].length} terminée</span><h1>${esc(s.titre)} : fait.</h1></div>
   </div>
   <div class="carte">
    <p>${esc(txt(s.fin))}</p>
    ${s.mode === "aveugle" ? `<p class="mute">Tes réponses restent cachées à ${esc(prenom(autre()))} jusqu'à ce que vous ayez tous les deux terminé cette section.</p>` : ""}
    ${suite ? `<button class="btn primaire large" data-go="suite">Section suivante : ${esc(D.sections[suite].titre)}</button>` : `<button class="btn primaire large" data-go="partage">Partager mes réponses</button>`}
    <button class="btn large" data-go="accueil">Faire une pause</button>
   </div>
  </section>`);
  ecran.querySelectorAll("[data-go]").forEach(b => b.addEventListener("click", () => b.dataset.go === "suite" ? aller("section", { sec: suite }) : aller(b.dataset.go)));
  app.appendChild(ecran);
 };

 /* ---------- widgets ---------- */
 const WIDGETS = {};
 WIDGETS.info = function (q, qid, zone) {
  zone.appendChild(h(`<div class="info">${q.photo ? `<img src="${photo(q.photo)}" alt="">` : ""}${q.corps.map(p => `<p>${esc(p)}</p>`).join("")}</div>`));
 };
 /* "choix" accepte aussi plusieurs réponses (demande de Manu) : stockage en tableau, anciennes réponses texte converties */
 function liste(v) { return Array.isArray(v) ? v : (v == null || v === "" ? [] : [v]); }
 WIDGETS.choix = function (q, qid, zone, maj) {
  let cur = liste(etat.reponses[qid]).slice();
  const ul = h(`<div class="options"></div>`);
  q.options.forEach(o => {
   const b = h(`<button class="opt multi ${cur.includes(o) ? "on" : ""}"><span class="coche"></span>${esc(o)}</button>`);
   b.addEventListener("click", () => {
    if (cur.includes(o)) cur = cur.filter(x => x !== o);
    else { cur.push(o); if (cur.length > 2) cur.shift(); } /* deux réponses maximum : la plus ancienne saute */
    ul.querySelectorAll(".opt").forEach((x, i) => x.classList.toggle("on", cur.includes(q.options[i])));
    noter(qid, cur); vibre(); maj();
   });
   ul.appendChild(b);
  });
  zone.appendChild(ul);
  zone.appendChild(h(`<p class="mute">Une ou deux réponses, pas plus.</p>`));
 };
 WIDGETS.multi = function (q, qid, zone, maj) {
  let cur = Array.isArray(etat.reponses[qid]) ? etat.reponses[qid].slice() : [];
  const ul = h(`<div class="options"></div>`);
  q.options.forEach(o => {
   const b = h(`<button class="opt multi ${cur.includes(o) ? "on" : ""}"><span class="coche"></span>${esc(o)}</button>`);
   b.addEventListener("click", () => { if (cur.includes(o)) cur = cur.filter(x => x !== o); else cur.push(o); b.classList.toggle("on"); noter(qid, cur); vibre(); maj(); });
   ul.appendChild(b);
  });
  zone.appendChild(ul);
  zone.appendChild(h(`<p class="mute">Plusieurs réponses possibles.</p>`));
 };
 WIDGETS.curseur = function (q, qid, zone, maj) {
  const cur = typeof etat.reponses[qid] === "number" ? etat.reponses[qid] : null;
  const el = h(`<div class="curseur">
   <div class="val">${cur == null ? "Glisse le curseur" : cur}</div>
   <input type="range" min="${q.min}" max="${q.max}" step="1" value="${cur == null ? Math.round((q.min + q.max) / 2) : cur}">
   <div class="labels"><span>${esc(q.labels[0])}</span><span>${esc(q.labels[1])}</span></div>
  </div>`);
  const inp = $("input", el), val = $(".val", el);
  inp.addEventListener("input", () => { val.textContent = inp.value; noter(qid, Number(inp.value)); maj(); });
  zone.appendChild(el);
 };
 WIDGETS.jauge = function (q, qid, zone, maj) {
  const cur = etat.reponses[qid] || {};
  const el = h(`<div class="curseur jauge">
   <div class="val">${cur.valeur == null ? "Glisse le curseur" : cur.valeur + " / 10"}</div>
   <input type="range" min="0" max="10" step="1" value="${cur.valeur == null ? 5 : cur.valeur}">
   <div class="labels"><span>Très inquiet·e</span><span>Serein·e</span></div>
   <label class="champ"><span>${esc(q.champ)}</span><textarea rows="4" placeholder="Écris librement...">${esc(cur.texte || "")}</textarea></label>
   <div class="historique"></div>
  </div>`);
  const inp = $("input", el), val = $(".val", el), ta = $("textarea", el);
  function save() {
   const v = { valeur: Number(inp.value), texte: ta.value };
   noter(qid, v);
   const hist = etat.jauges[qid] || []; const last = hist[hist.length - 1];
   if (!last || last.valeur !== v.valeur) { hist.push({ date: new Date().toISOString().slice(0, 10), valeur: v.valeur }); etat.jauges[qid] = hist; sauver(); }
   maj();
  }
  inp.addEventListener("input", () => { val.textContent = inp.value + " / 10"; save(); });
  ta.addEventListener("input", save);
  const hist = etat.jauges[qid] || [];
  if (hist.length > 1) $(".historique", el).innerHTML = `<p class="mute">Évolution : ${hist.map(x => x.date + " : " + x.valeur).join(" · ")}</p>`;
  zone.appendChild(el);
 };
 WIDGETS.texte = function (q, qid, zone, maj) {
  const cur = etat.reponses[qid] || "";
  const el = q.long ? h(`<textarea class="texte" rows="7" placeholder="Écris librement...">${esc(cur)}</textarea>`) : h(`<input class="texte" type="text" value="${esc(cur)}" placeholder="Ta réponse">`);
  el.addEventListener("input", () => { noter(qid, el.value); maj(); });
  zone.appendChild(el);
  zone.appendChild(h(`<p class="mute">Facultatif, mais c'est souvent ici que se trouve l'essentiel.</p>`));
 };
 WIDGETS.nombre = function (q, qid, zone, maj) {
  const cur = etat.reponses[qid];
  const el = h(`<div class="nombre"><input type="number" inputmode="numeric" min="0" step="50" value="${cur == null ? "" : esc(cur)}" placeholder="0"><span>${esc(q.unite)}</span></div>`);
  const inp = $("input", el);
  inp.addEventListener("input", () => { noter(qid, inp.value === "" ? null : Number(inp.value)); maj(); });
  zone.appendChild(el);
 };
 WIDGETS.date = function (q, qid, zone, maj) {
  const cur = etat.reponses[qid] || "";
  const el = h(`<input class="texte" type="date" value="${esc(cur)}">`);
  el.addEventListener("input", () => { noter(qid, el.value); maj(); });
  zone.appendChild(el);
 };
 WIDGETS.swipe = function (q, qid, zone, maj) {
  const cur = Object.assign({}, etat.reponses[qid] || {});
  const restantes = () => q.cartes.filter(c => !cur[c.id]);
  const el = h(`<div class="swipe">
   <div class="pile"></div>
   <div class="verdicts">
    <button class="v non" data-v="non">Non</button>
    <button class="v veto" data-v="veto">Veto</button>
    <button class="v bof" data-v="bof">Pourquoi pas</button>
    <button class="v oui" data-v="oui">Coup de cœur</button>
   </div>
   <p class="mute compte-cartes"></p>
   <div class="recap"></div>
  </div>`);
  const pile = $(".pile", el), compte = $(".compte-cartes", el), recap = $(".recap", el), verdicts = $(".verdicts", el);
  function dessiner() {
   pile.innerHTML = "";
   const r = restantes();
   compte.textContent = r.length ? `${q.cartes.length - r.length + 1} / ${q.cartes.length}. Glisse la carte à droite pour un coup de cœur, à gauche pour un non, ou utilise les boutons.` : "Toutes les cartes sont vues. Tu peux corriger ci-dessous.";
   verdicts.hidden = !r.length;
   r.slice(0, 2).reverse().forEach((c, k, arr) => {
    const carte = h(`<article class="carte-swipe ${k === arr.length - 1 ? "dessus" : "dessous"}" style="background-image:url('${photo(c.photo)}')">
     <div class="cs-txt"><h3>${esc(c.nom)}</h3><p>${esc(c.texte)}</p></div>
     <span class="tampon oui">Coup de cœur</span><span class="tampon non">Non</span></article>`);
    pile.appendChild(carte);
   });
   const dessus = $(".carte-swipe.dessus", pile);
   if (dessus) geste(dessus, r[0]);
   recap.innerHTML = q.cartes.filter(c => cur[c.id]).map(c => `<div class="recap-ligne"><span>${esc(c.nom)}</span><select data-id="${c.id}">
    ${["oui", "bof", "non", "veto"].map(v => `<option value="${v}" ${cur[c.id] === v ? "selected" : ""}>${{ oui: "Coup de cœur", bof: "Pourquoi pas", non: "Non", veto: "Veto" }[v]}</option>`).join("")}</select></div>`).join("");
   recap.querySelectorAll("select").forEach(s => s.addEventListener("change", () => { poser(s.dataset.id, s.value, true); }));
  }
  function poser(id, v, silencieux) {
   cur[id] = v; noter(qid, cur);
   if (v === "veto") etat.vetos[id] = { par: moi(), date: new Date().toISOString().slice(0, 10) }; else if (etat.vetos[id] && etat.vetos[id].par === moi()) delete etat.vetos[id];
   sauver(); vibre(); maj(); if (!silencieux) dessiner(); else dessiner();
  }
  function geste(carte, c) {
   let x0 = null, dx = 0;
   const debut = e => { x0 = (e.touches ? e.touches[0] : e).clientX; carte.style.transition = "none"; };
   const bouge = e => { if (x0 == null) return; dx = (e.touches ? e.touches[0] : e).clientX - x0; carte.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; carte.classList.toggle("vers-oui", dx > 50); carte.classList.toggle("vers-non", dx < -50); };
   const fin = () => { if (x0 == null) return; carte.style.transition = ""; if (dx > 90) { carte.style.transform = "translateX(120vw) rotate(20deg)"; setTimeout(() => poser(c.id, "oui"), 180); } else if (dx < -90) { carte.style.transform = "translateX(-120vw) rotate(-20deg)"; setTimeout(() => poser(c.id, "non"), 180); } else { carte.style.transform = ""; carte.classList.remove("vers-oui", "vers-non"); } x0 = null; dx = 0; };
   carte.addEventListener("touchstart", debut, { passive: true }); carte.addEventListener("touchmove", bouge, { passive: true }); carte.addEventListener("touchend", fin);
   carte.addEventListener("mousedown", debut); window.addEventListener("mousemove", bouge); window.addEventListener("mouseup", fin);
  }
  verdicts.querySelectorAll(".v").forEach(b => b.addEventListener("click", () => { const r = restantes(); if (r.length) poser(r[0].id, b.dataset.v); }));
  dessiner();
  zone.appendChild(el);
 };

 /* ---------- partage (export / import) ---------- */
 function exporter() {
  return { app: "van2028", version: D.version, profil: moi(), exporte: new Date().toISOString(), reponses: etat.reponses, horodatage: etat.horodatage, terminees: etat.terminees, vetos: etat.vetos, resolutions: etat.resolutions, jauges: etat.jauges };
 }
 routes.partage = function () {
  const json = JSON.stringify(exporter());
  const nbFinies = Object.keys(etat.terminees).length;
  app.innerHTML = "";
  const ecran = h(`<section class="ecran">
   <div class="hero court" style="background-image:url('${photo("peloponnese")}')"><button class="retour">←</button><div class="hero-txt"><h1>Partager mes réponses</h1></div></div>
   <div class="carte">
    <p>Tes réponses vivent sur ce téléphone. Pour la mise en commun, envoie ce fichier à ${esc(prenom(autre()))} (et à Claude pour la suite du plan). Seules les sections <b>terminées</b> (${nbFinies} sur ${D.parcours[moi()].length}) seront dévoilées, et uniquement si ${esc(prenom(autre()))} a aussi terminé la même section.</p>
    <button class="btn primaire large" data-a="partager">Envoyer (WhatsApp, e-mail...)</button>
    <button class="btn large" data-a="copier">Copier le texte</button>
    <button class="btn large" data-a="telecharger">Télécharger le fichier</button>
    <p class="ok" hidden></p>
   </div>
   <div class="carte">
    <h2>Recevoir les réponses de ${esc(prenom(autre()))}</h2>
    <p class="mute">Colle ici le texte reçu, ou choisis le fichier.</p>
    <textarea class="texte" rows="4" placeholder="Colle le texte ici"></textarea>
    <input type="file" accept=".json,application/json,text/plain">
    <button class="btn primaire large" data-a="importer">Importer</button>
    <p class="erreur" hidden></p>
    ${etat.partenaire ? `<p class="ok">Réponses de ${esc(prenom(autre()))} reçues le ${esc(new Date(etat.partenaire.exporte).toLocaleString("fr-FR"))}.</p>` : ""}
   </div>
  </section>`);
  $(".retour", ecran).addEventListener("click", () => aller("accueil"));
  const okmsg = $(".ok[hidden]", ecran);
  const nomFichier = `reponses-${moi()}-${new Date().toISOString().slice(0, 10)}.json`;
  $("[data-a=partager]", ecran).addEventListener("click", async () => {
   const fichier = new File([json], nomFichier, { type: "application/json" });
   try {
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) { await navigator.share({ files: [fichier], title: "Mes réponses" }); return; }
    if (navigator.share) { await navigator.share({ title: "Mes réponses", text: json }); return; }
   } catch (e) { if (e.name === "AbortError") return; }
   await navigator.clipboard.writeText(json); okmsg.hidden = false; okmsg.textContent = "Partage indisponible ici : le texte est copié, colle-le dans un message.";
  });
  $("[data-a=copier]", ecran).addEventListener("click", async () => { await navigator.clipboard.writeText(json); okmsg.hidden = false; okmsg.textContent = "Copié. Colle-le dans un message à " + prenom(autre()) + " ou à Claude."; });
  $("[data-a=telecharger]", ecran).addEventListener("click", () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = nomFichier; a.click(); });
  const ta = $("textarea", ecran), fi = $("input[type=file]", ecran), err = $(".erreur", ecran);
  fi.addEventListener("change", () => { const f = fi.files[0]; if (f) f.text().then(t => { ta.value = t; }); });
  $("[data-a=importer]", ecran).addEventListener("click", () => {
   try {
    const d = JSON.parse(ta.value.trim());
    if (d.app !== "van2028" || !d.profil) throw new Error("format");
    if (d.profil === moi()) throw new Error("Ce sont tes propres réponses, pas celles de " + prenom(autre()) + ".");
    etat.partenaire = d; sauver(); aller("commun");
   } catch (e) { err.hidden = false; err.textContent = e.message === "format" || e instanceof SyntaxError ? "Ce texte n'est pas un fichier de réponses de cette app." : e.message; }
  });
  app.appendChild(ecran);
 };

 /* ---------- mise en commun ---------- */
 function compare(q, qid, a, b) {
  /* retourne { statut: "match" | "diverge" | "lecture", detail } */
  if (a == null || b == null) return { statut: "lecture" };
  const t = q.type;
  if (t === "choix") {
   /* match dès qu'une réponse est commune : chacun a coché une ou deux options */
   const A = new Set(liste(a)), B = new Set(liste(b)); const inter = [...A].filter(x => B.has(x));
   return { statut: inter.length ? "match" : "diverge", communs: inter };
  }
  if (t === "multi") {
   const A = new Set(a), B = new Set(b); const inter = [...A].filter(x => B.has(x)); const union = new Set([...A, ...B]);
   return { statut: union.size && inter.length / union.size >= 0.5 ? "match" : "diverge", communs: inter };
  }
  if (t === "curseur" || t === "nombre") {
   const ecart = Math.abs(a - b); const tol = t === "curseur" ? (q.max - q.min) * 0.2 : Math.max(a, b) * 0.2;
   return { statut: ecart <= tol ? "match" : "diverge" };
  }
  if (t === "date") return { statut: a === b ? "match" : Math.abs(new Date(a) - new Date(b)) <= 14 * 864e5 ? "match" : "diverge" };
  if (t === "swipe") {
   const pos = v => v === "oui" || v === "bof", neg = v => v === "non" || v === "veto";
   const communs = q.cartes.filter(c => a[c.id] === "oui" && b[c.id] === "oui").map(c => c.nom);
   const ok = q.cartes.filter(c => pos(a[c.id]) && pos(b[c.id]) && !(a[c.id] === "oui" && b[c.id] === "oui")).map(c => c.nom);
   const conflits = q.cartes.filter(c => (pos(a[c.id]) && neg(b[c.id])) || (neg(a[c.id]) && pos(b[c.id])));
   return { statut: conflits.length ? "diverge" : "match", communs, ok, conflits };
  }
  return { statut: "lecture" };
 }
 function fmt(q, v) {
  if (v == null || v === "") return "<i class='mute'>pas de réponse</i>";
  if (q.type === "multi" || q.type === "choix") return "<ul class='puces'>" + liste(v).map(x => `<li>${esc(x)}</li>`).join("") + "</ul>";
  if (q.type === "jauge") return `<b>${v.valeur} / 10</b>${v.texte ? "<br>" + esc(v.texte) : ""}`;
  if (q.type === "swipe") return "<ul class='puces'>" + q.cartes.map(c => v[c.id] ? `<li>${esc(c.nom)} : ${{ oui: "coup de cœur", bof: "pourquoi pas", non: "non", veto: "VETO" }[v[c.id]]}</li>` : "").join("") + "</ul>";
  if (q.type === "nombre") return `<b>${esc(v)} ${esc(q.unite)}</b>`;
  if (q.type === "curseur") return `<b>${esc(v)}</b> (de ${q.min} à ${q.max})`;
  if (q.type === "info") return "lu";
  return esc(v);
 }
 routes.commun = function () {
  const P = etat.partenaire;
  app.innerHTML = "";
  const ecran = h(`<section class="ecran commun">
   <div class="hero court" style="background-image:url('${photo("corse")}')"><button class="retour">←</button><div class="hero-txt"><h1>Mise en commun</h1></div></div>
  </section>`);
  $(".retour", ecran).addEventListener("click", () => aller("accueil"));
  if (!P) {
   ecran.appendChild(h(`<div class="carte"><p>Pour voir les matchs et les points à résoudre, il faut d'abord recevoir les réponses de ${esc(prenom(autre()))}.</p><button class="btn primaire large">Recevoir ses réponses</button></div>`));
   $(".btn", ecran).addEventListener("click", () => aller("partage"));
   app.appendChild(ecran); return;
  }
  let nbMatch = 0, nbPoints = 0, nbVerrou = 0;
  const vetos = Object.assign({}, P.vetos || {}, etat.vetos || {});
  const ordre = D.parcours[moi()];
  const blocs = [];
  for (const sec of ordre) {
   const s = D.sections[sec];
   const ouverte = s.mode === "commun" || (etat.terminees[sec] && P.terminees && P.terminees[sec]);
   if (!ouverte) { nbVerrou++; blocs.push(h(`<div class="carte verrou"><b>${esc(s.titre)}</b><p class="mute">Verrouillée : ${etat.terminees[sec] ? esc(prenom(autre())) + " n'a pas encore terminé cette section." : "tu n'as pas encore terminé cette section."}</p></div>`)); continue; }
   const bloc = h(`<div class="bloc-section"><h2>${esc(s.titre)} <span class="mode">${s.mode === "aveugle" ? "dévoilée" : "commune"}</span></h2></div>`);
   for (const qid of s.questions) {
    const q = D.questions[qid]; if (q.type === "info") continue;
    const a = etat.reponses[qid], b = P.reponses[qid];
    if (q.profils) { bloc.appendChild(h(`<div class="carte lecture"><b>${esc(q.titre)}</b><p>${q.profils.includes(moi()) ? fmt(q, a) : fmt(q, b)}</p></div>`)); continue; }
    const c = compare(q, qid, a, b);
    const cote = `<div class="cote-a-cote"><div><span class="qui">${esc(prenom(moi()))}</span>${fmt(q, a)}</div><div><span class="qui">${esc(prenom(autre()))}</span>${fmt(q, b)}</div></div>`;
    if (c.statut === "match") {
     nbMatch++;
     bloc.appendChild(h(`<div class="carte match"><span class="etiquette">Match</span><b>${esc(q.titre)}</b>${cote}${c.communs && c.communs.length ? `<p class="ok">En commun : ${c.communs.map(esc).join(", ")}</p>` : ""}${c.ok && c.ok.length ? `<p class="mute">Possibles pour les deux : ${c.ok.map(esc).join(", ")}</p>` : ""}</div>`));
    } else if (c.statut === "diverge") {
     nbPoints++;
     const res = etat.resolutions[qid] || { statut: "ouvert", decision: "" };
     const el = h(`<div class="carte point ${res.statut}"><span class="etiquette">Point à résoudre</span><b>${esc(q.titre)}</b>${cote}
      ${c.conflits && c.conflits.length ? `<p class="warn">Désaccord sur : ${c.conflits.map(x => esc(x.nom)).join(", ")}</p>` : ""}
      ${c.communs && c.communs.length ? `<p class="ok">Coups de cœur communs : ${c.communs.map(esc).join(", ")}</p>` : ""}
      ${q.enjeu ? `<p><b>Pourquoi ça compte :</b> ${esc(q.enjeu)}</p>` : ""}
      ${q.compromis ? `<p><b>Compromis possibles :</b></p><ol>${q.compromis.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : ""}
      <div class="resolution"><label>Statut <select>${["ouvert", "en discussion", "résolu"].map(x => `<option ${res.statut === x ? "selected" : ""}>${x}</option>`).join("")}</select></label>
      <label>Décision finale <input type="text" value="${esc(res.decision)}" placeholder="Ce qu'on a décidé ensemble"></label></div></div>`);
     const sel = $("select", el), inp = $("input", el);
     const save = () => { etat.resolutions[qid] = { statut: sel.value, decision: inp.value, date: new Date().toISOString().slice(0, 10) }; sauver(); el.className = "carte point " + sel.value; };
     sel.addEventListener("change", save); inp.addEventListener("input", save);
     bloc.appendChild(el);
    } else {
     bloc.appendChild(h(`<div class="carte lecture"><span class="etiquette">À lire ensemble</span><b>${esc(q.titre)}</b>${cote}</div>`));
    }
   }
   blocs.push(bloc);
  }
  const vetoListe = Object.keys(vetos).map(id => { const c = D.questions.pays_swipe.cartes.find(x => x.id === id); return c ? `<li>${esc(c.nom)} : veto de ${esc(prenom(vetos[id].par))} (${esc(vetos[id].date)})${vetos[id].par === moi() ? " <i class='mute'>(tu peux le lever dans la section Tes envies)</i>" : " <i class='mute'>(seul son auteur peut le lever)</i>"}</li>` : ""; }).join("");
  ecran.appendChild(h(`<div class="carte resume"><div class="chiffres"><div><b>${nbMatch}</b><span>matchs</span></div><div><b>${nbPoints}</b><span>points à résoudre</span></div><div><b>${nbVerrou}</b><span>sections verrouillées</span></div></div>
   <p class="mute">Réponses de ${esc(prenom(autre()))} reçues le ${esc(new Date(P.exporte).toLocaleString("fr-FR"))}. Les points à résoudre ne sont jamais lissés : chaque désaccord a sa carte, son enjeu et ses compromis.</p>
   ${vetoListe ? `<p><b>Vetos :</b></p><ul class="puces">${vetoListe}</ul>` : "<p class='mute'>Aucun veto posé.</p>"}
   <button class="btn large" data-a="bilan">Copier le bilan pour Claude</button></div>`));
  $("[data-a=bilan]", ecran).addEventListener("click", async () => {
   await navigator.clipboard.writeText(JSON.stringify({ app: "van2028-bilan", version: D.version, genere: new Date().toISOString(), moi: exporter(), partenaire: P }));
   alert("Bilan copié : colle-le dans la conversation avec Claude.");
  });
  blocs.forEach(b => ecran.appendChild(b));
  app.appendChild(ecran);
 };

 /* ---------- crédits ---------- */
 routes.credits = function () {
  app.innerHTML = "";
  const ecran = h(`<section class="ecran">
   <div class="hero court" style="background-image:url('${photo("lac_montagne")}')"><button class="retour">←</button><div class="hero-txt"><h1>Crédits et règles</h1></div></div>
   <div class="carte"><h2>Les règles</h2>
    <ul class="puces">
     <li>Mode aveugle : chacun répond sur son propre téléphone ; les réponses ne quittent le téléphone que par le partage volontaire, et la mise en commun ne dévoile une section que si les deux l'ont terminée.</li>
     <li>Sections communes (budget, règles du jeu) : visibles et modifiables par les deux, avec la date de chaque réponse.</li>
     <li>Veto : chacun peut écarter un pays sans se justifier ; seul son auteur peut le lever.</li>
     <li>Niveaux d'information utilisés dans les textes : [FAIT SOURCÉ], [DÉCLARÉ], [INFÉRENCE], [OPINION/HYPOTHÈSE], [INCERTAIN].</li>
     <li>Aucune réservation, aucun paiement, aucun message à un camping sans le « GO » explicite des deux.</li>
    </ul></div>
   <div class="carte"><h2>Photos</h2><p class="mute">Toutes les photos viennent de Wikimedia Commons, sous licence libre. Cliquer ouvre la page du fichier avec l'auteur complet.</p>
    <ul class="puces credits">${Object.entries(D.photos).map(([k, p]) => `<li><a href="${p.page}" target="_blank" rel="noopener">${esc(k)}</a> : ${p.auteur ? esc(p.auteur) + ", " : ""}${esc(p.licence)}</li>`).join("")}</ul></div>
  </section>`);
  $(".retour", ecran).addEventListener("click", () => aller("accueil"));
  app.appendChild(ecran);
 };

 rendre();
})();
