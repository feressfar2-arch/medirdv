"use strict";
const SERVICES = {
  "Médecine générale":["Dr Jebali","Dr Khelifi"],
  "Cardiologie":["Dr Ben Salah","Dr Trabelsi"],
  "Pédiatrie":["Dr Gharbi"],
  "Dermatologie":["Dr Mansour"],
  "Radiologie":["Dr Hamdi"]
};
const HEURES = []; for(let h=8;h<17;h++){ ["00","30"].forEach(m=>{ if(!(h===12||h===13)) HEURES.push(String(h).padStart(2,"0")+":"+m); }); }
const KEY = "medirdv:rdv";
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const iso = d => d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const fmt = s => new Date(s+"T12:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
const LABEL = {attente:"En attente",confirme:"Confirmé",annule:"Annulé"};

/* ---- Données (localStorage, avec repli en mémoire) ---- */
let mem = null;
function load(){
  try{ const r = localStorage.getItem(KEY); if(r) return JSON.parse(r); }catch(e){ if(mem) return mem; }
  return mem || seed();
}
function save(list){ mem = list; try{ localStorage.setItem(KEY, JSON.stringify(list)); }catch(e){} }
function seed(){
  const d = n => { const x = new Date(); x.setDate(x.getDate()+n); while([0,6].includes(x.getDay())) x.setDate(x.getDate()+1); return iso(x); };
  const l = [
    {code:"RDV-1001",nom:"Amel Gharbi",tel:"20 111 222",email:"",service:"Cardiologie",medecin:"Dr Ben Salah",date:d(1),heure:"09:00",motif:"Contrôle annuel",statut:"confirme"},
    {code:"RDV-1002",nom:"Karim Mejri",tel:"22 333 444",email:"",service:"Pédiatrie",medecin:"Dr Gharbi",date:d(1),heure:"10:30",motif:"Fièvre depuis 2 jours",statut:"attente"},
    {code:"RDV-1003",nom:"Salma Chaabane",tel:"98 555 666",email:"",service:"Dermatologie",medecin:"Dr Mansour",date:d(2),heure:"14:00",motif:"Éruption cutanée",statut:"attente"}
  ];
  save(l); return l;
}
let rdvs = load();

/* ---- Onglets ---- */
function show(which){
  $("v-patient").hidden = which!=="patient"; $("v-staff").hidden = which!=="staff";
  $("t-patient").setAttribute("aria-selected", which==="patient"); $("t-staff").setAttribute("aria-selected", which==="staff");
  if(which==="staff") renderStaff();
}
$("t-patient").onclick = () => show("patient");
$("t-staff").onclick = () => show("staff");

/* ---- Patient : formulaire ---- */
let slotChoisi = null;
const today = iso(new Date());
$("date").min = today;
$("service").innerHTML = Object.keys(SERVICES).map(s=>`<option>${esc(s)}</option>`).join("");
function fillMedecins(){ $("medecin").innerHTML = SERVICES[$("service").value].map(m=>`<option>${esc(m)}</option>`).join(""); renderSlots(); }
function estWeekend(s){ return [0,6].includes(new Date(s+"T12:00").getDay()); }
function renderSlots(){
  slotChoisi = null; const box = $("slots"), d = $("date").value;
  box.innerHTML = "";
  if(!d){ $("slotHint").textContent = "Choisissez une date pour voir les créneaux libres."; return; }
  if(estWeekend(d)){ $("slotHint").textContent = "L’hôpital ne prend pas de rendez-vous le week-end. Choisissez un jour de semaine."; return; }
  const pris = rdvs.filter(r=>r.medecin===$("medecin").value && r.date===d && r.statut!=="annule").map(r=>r.heure);
  const maintenant = new Date().toTimeString().slice(0,5);
  HEURES.forEach(h=>{
    const b = document.createElement("button");
    b.type="button"; b.className="slot"; b.textContent=h; b.setAttribute("aria-pressed","false");
    b.disabled = pris.includes(h) || (d===today && h<=maintenant);
    b.onclick = () => { slotChoisi=h; [...box.children].forEach(x=>x.setAttribute("aria-pressed", x===b)); };
    box.appendChild(b);
  });
  const libres = [...box.children].filter(b=>!b.disabled).length;
  $("slotHint").textContent = libres ? libres+" créneaux libres le "+fmt(d)+"." : "Aucun créneau libre ce jour-là. Essayez une autre date.";
}
$("service").onchange = fillMedecins; $("medecin").onchange = renderSlots; $("date").onchange = renderSlots;
fillMedecins();

function genCode(){ let c; do{ c = "RDV-"+(1000+Math.floor(Math.random()*9000)); }while(rdvs.some(r=>r.code===c)); return c; }
$("book").onclick = () => {
  const nom=$("nom").value.trim(), tel=$("tel").value.trim(), date=$("date").value, err=$("err");
  if(!date) return err.textContent="Choisissez une date.";
  if(!slotChoisi) return err.textContent="Choisissez un créneau horaire.";
  if(nom.length<3) return err.textContent="Saisissez votre nom complet.";
  if(!/^[0-9 +]{8,15}$/.test(tel)) return err.textContent="Saisissez un numéro de téléphone valide (8 chiffres minimum).";
  if(rdvs.some(r=>r.medecin===$("medecin").value && r.date===date && r.heure===slotChoisi && r.statut!=="annule")){ renderSlots(); return err.textContent="Ce créneau vient d’être pris. Choisissez-en un autre."; }
  err.textContent="";
  const r = {code:genCode(),nom,tel,email:$("email").value.trim(),service:$("service").value,medecin:$("medecin").value,date,heure:slotChoisi,motif:$("motif").value.trim(),statut:"attente"};
  rdvs.push(r); save(rdvs);
  $("tCode").textContent = r.code;
  $("tInfo").innerHTML = `${esc(r.service)} · ${esc(r.medecin)}<br>${esc(fmt(r.date))} à ${esc(r.heure)}`;
  $("ticketCard").hidden = false; $("ticketCard").scrollIntoView({behavior:"smooth",block:"nearest"});
  ["nom","tel","email","motif"].forEach(i=>$(i).value=""); renderSlots();
};

/* ---- Patient : retrouver / annuler ---- */
function lookup(){
  const c = $("lookup").value.trim().toUpperCase(), box = $("lookRes"), r = rdvs.find(x=>x.code===c);
  if(!r){ box.innerHTML = `<p class="err">Aucun rendez-vous avec ce code. Vérifiez-le et réessayez.</p>`; return; }
  box.innerHTML = `<p><span class="badge b-${r.statut}">${LABEL[r.statut]}</span></p>
    <p style="margin:6px 0">${esc(r.service)} · ${esc(r.medecin)}<br>${esc(fmt(r.date))} à ${esc(r.heure)}<br>Patient : ${esc(r.nom)}</p>
    ${r.statut!=="annule" ? `<button class="btn bad sm" id="cancelMine">Annuler ce rendez-vous</button>` : ""}`;
  const b = $("cancelMine"); if(b) b.onclick = () => { r.statut="annule"; save(rdvs); renderSlots(); lookup(); };
}
$("lookBtn").onclick = lookup;
$("lookup").onkeydown = e => { if(e.key==="Enter") lookup(); };

/* ---- Hôpital ---- */
let connecte = false;
$("loginBtn").onclick = () => {
  if($("pwd").value==="hopital2026"){ connecte=true; $("lerr").textContent=""; $("pwd").value=""; renderStaff(); }
  else $("lerr").textContent = "Mot de passe incorrect.";
};
$("pwd").onkeydown = e => { if(e.key==="Enter") $("loginBtn").click(); };
$("logout").onclick = () => { connecte=false; renderStaff(); };
$("fServ").innerHTML = `<option value="">Tous</option>` + Object.keys(SERVICES).map(s=>`<option>${esc(s)}</option>`).join("");
["fDate","fServ","fStat"].forEach(i=>$(i).onchange = renderStaff);
$("reset").onclick = () => { $("fDate").value=""; $("fServ").value=""; $("fStat").value=""; renderStaff(); };

function setStatut(code, s){ const r = rdvs.find(x=>x.code===code); if(r){ r.statut=s; save(rdvs); renderStaff(); renderSlots(); } }
function supprimer(code){
  const b = document.querySelector(`[data-del="${code}"]`);
  if(b.dataset.sure){ rdvs = rdvs.filter(x=>x.code!==code); save(rdvs); renderStaff(); renderSlots(); }
  else { b.dataset.sure="1"; b.textContent="Confirmer ?"; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.sure; b.textContent="Supprimer"; } },3000); }
}
function renderStaff(){
  $("login").hidden = connecte; $("dash").hidden = !connecte; if(!connecte) return;
  const n = s => rdvs.filter(r=>r.statut===s).length;
  $("stats").innerHTML = `<div class="stat"><b>${rdvs.length}</b>Total</div><div class="stat"><b>${n("attente")}</b>À confirmer</div><div class="stat"><b>${n("confirme")}</b>Confirmés</div><div class="stat"><b>${n("annule")}</b>Annulés</div>`;
  const d=$("fDate").value, s=$("fServ").value, st=$("fStat").value;
  const list = rdvs.filter(r=>(!d||r.date===d)&&(!s||r.service===s)&&(!st||r.statut===st)).sort((a,b)=>(a.date+a.heure).localeCompare(b.date+b.heure));
  $("none").hidden = list.length>0;
  $("rows").innerHTML = list.map(r=>`<tr>
    <td><b>${esc(r.code)}</b></td>
    <td>${esc(r.nom)}<br><span class="hint">${esc(r.tel)}${r.motif?" · "+esc(r.motif):""}</span></td>
    <td>${esc(r.service)}<br><span class="hint">${esc(r.medecin)}</span></td>
    <td>${esc(fmt(r.date))}<br>${esc(r.heure)}</td>
    <td><span class="badge b-${r.statut}">${LABEL[r.statut]}</span></td>
    <td><div class="acts">
      ${r.statut!=="confirme"&&r.statut!=="annule"?`<button class="btn sm" data-ok="${esc(r.code)}">Confirmer</button>`:""}
      ${r.statut!=="annule"?`<button class="btn alt sm" data-no="${esc(r.code)}">Annuler</button>`:""}
      <button class="btn bad sm" data-del="${esc(r.code)}">Supprimer</button></div></td></tr>`).join("");
  document.querySelectorAll("[data-ok]").forEach(b=>b.onclick=()=>setStatut(b.dataset.ok,"confirme"));
  document.querySelectorAll("[data-no]").forEach(b=>b.onclick=()=>setStatut(b.dataset.no,"annule"));
  document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>supprimer(b.dataset.del));
}
