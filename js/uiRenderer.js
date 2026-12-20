import {Store} from "./stateManager.js";
const $=id=>document.getElementById(id);
const categoryNames={study:"STUDY",code:"CODE",health:"HEALTH",reading:"READING",career:"CAREER",personal:"PERSONAL",life:"LIFE",extra:"EXTRA",penalty:"PENALTY",reward:"REWARD"};
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

function renderQuests(state,target){
  const today=Store.today();
  $(target).innerHTML=state.quests.map(q=>{const done=q.doneDate===today;return `<div class="quest-item ${done?"completed":""}"><input class="quest-check" type="checkbox" data-quest="${q.id}" ${done?"checked disabled":""}><div class="quest-copy"><strong>${escapeHTML(q.title)}</strong><span>${categoryNames[q.category]||q.category} · DAILY DIRECTIVE</span></div><span class="quest-xp">+${q.xp} XP</span></div>`}).join("");
}
function renderEquipment(){
  const list=Store.getEquipment();
  $("equipment-grid").innerHTML=list.map(eq=>`<article class="panel reward-card ${eq.unlocked?"unlocked":"locked"}"><div class="reward-icon">${eq.icon}</div><h3>${escapeHTML(eq.name)}</h3><p>${escapeHTML(eq.bonus)}</p><div class="cost">${eq.unlocked?"EQUIPADO / ATIVO":`DESBLOQUEIA COM ${eq.reqStreak} DIAS SEGUIDOS`}</div></article>`).join("");
  const activeCount=list.filter(e=>e.unlocked).length;
  $("active-equip-count").textContent=`${activeCount} / ${list.length}`;
}
function renderSkills(state){
  $("skill-tree").innerHTML=state.skills.map(s=>{const pct=Math.min(100,s.xp/(s.level*250)*100);return `<article class="panel skill-card"><div class="panel-kicker">${categoryNames[s.domain]||s.domain} // SKILL NODE</div><h3>${escapeHTML(s.name)}</h3><p>${escapeHTML(s.description)}</p><div class="skill-level"><span>LEVEL ${s.level}</span><span>${s.xp} / ${s.level*250} XP</span></div><div class="mini-track"><i style="width:${pct}%"></i></div><button data-skill="${s.id}">TRAIN NODE · 35 GOLD</button></article>`}).join("");
}
function renderHistory(state){
  const search=$("history-search").value.toLowerCase(),filter=$("history-filter").value;
  const rows=state.history.filter(h=>(filter==="all"||h.category===filter)&&h.topic.toLowerCase().includes(search));
  $("history-table").innerHTML=rows.map(h=>`<tr><td>${new Date(h.date).toLocaleDateString("pt-BR")}</td><td>${escapeHTML(h.topic)}</td><td>${categoryNames[h.category]||h.category}</td><td>${h.minutes} MIN</td><td>${h.xp>=0?"+":""}${h.xp}</td><td>${h.gold>=0?"+":""}${h.gold}</td></tr>`).join("");
  $("history-empty").classList.toggle("hidden",rows.length>0);
}
function renderRewards(state){
  $("reward-shop").innerHTML=state.rewards.map(r=>`<article class="panel reward-card"><div class="reward-icon">${escapeHTML(r.icon||"✧")}</div><h3>${escapeHTML(r.name)}</h3><p>${escapeHTML(r.description)}</p><div class="cost">${r.cost} GOLD</div><button class="secondary-button" data-redeem="${r.id}" ${state.player.gold<r.cost?"disabled":""}>REDEEM REWARD</button></article>`).join("");
}
function renderGoals(state){
  const g=state.goals;
  $("hero-savings").textContent=`R$ ${Number(g.savingsTarget).toLocaleString("pt-BR")}`;
  $("hero-income").textContent=`R$ ${Number(g.incomeTarget).toLocaleString("pt-BR")}`;
  $("hero-trips").textContent=String(g.tripsTarget).padStart(2,"0");
  const cards=[
    ["FINANCIAL RESERVE",`R$ ${Number(g.currentSavings).toLocaleString("pt-BR")}`,`Meta: R$ ${Number(g.savingsTarget).toLocaleString("pt-BR")}`],
    ["MONTHLY INCOME",`R$ ${Number(g.incomeTarget).toLocaleString("pt-BR")}`,"Objetivo de renda mensal"],
    ["EXPERIENCES",String(g.tripsTarget),"Viagens planejadas"]
  ];
  $("goal-grid").innerHTML=cards.map(c=>`<article class="panel goal-card"><h3>${c[0]}</h3><div class="goal-number">${c[1]}</div><p>${c[2]||""}</p></article>`).join("");
  const canEdit=Store.canEditCalibration();
  $("goal-save-btn").disabled=!canEdit;
  $("goal-lock-note").textContent=canEdit?"EDIÇÃO LIBERADA":`TRAVADO: ${Math.max(0,state.lockStreakTarget-state.player.streak)} DIAS RESTANTES`;
}
function drawRadar(attrs){
  const canvas=$("radar-chart");if(!canvas)return;
  const ctx=canvas.getContext("2d"),w=canvas.width,h=canvas.height,cx=w/2,cy=h/2+3,r=74;
  ctx.clearRect(0,0,w,h);
  const keys=["INT","STR","AGI","PER","WIS"],max=Math.max(8,...keys.map(k=>attrs[k]));
  for(let ring=1;ring<=4;ring++){ctx.beginPath();keys.forEach((k,i)=>{const a=-Math.PI/2+i*2*Math.PI/5,rr=r*ring/4,x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.strokeStyle="#29415a";ctx.lineWidth=1;ctx.stroke();}
  keys.forEach((k,i)=>{const a=-Math.PI/2+i*2*Math.PI/5;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.strokeStyle="#29415a";ctx.stroke();ctx.fillStyle="#94a3b8";ctx.font="10px JetBrains Mono";ctx.textAlign="center";ctx.fillText(k,cx+Math.cos(a)*(r+17),cy+Math.sin(a)*(r+17)+3);});
  ctx.beginPath();keys.forEach((k,i)=>{const a=-Math.PI/2+i*2*Math.PI/5,rr=Math.min(r,Math.max(5,attrs[k]/max*r));const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.fillStyle="rgba(0,229,255,.16)";ctx.strokeStyle="#00e5ff";ctx.lineWidth=2;ctx.fill();ctx.stroke();
}
export function render(state){
  const p=state.player,next=Store.xpForNextLevel(p.level),rank=Store.rankForLevel(p.level),pct=Math.min(100,p.xp/next*100);
  $("player-name").textContent=p.name.toUpperCase();$("player-title").textContent=p.title;$("main-directive-copy").textContent=p.directive;
  $("rank").textContent=rank;$("level-label").textContent=`LEVEL ${p.level}`;$("gold-label").textContent=`${p.gold} GOLD`;
  $("xp-label").textContent=`${p.xp} / ${next} XP`;$("xp-bar").style.width=`${pct}%`;$("xp-next").textContent=`${next-p.xp} XP TO NEXT LEVEL`;$("xp-percent").textContent=`${Math.floor(pct)}%`;
  $("streak-label").textContent=`${p.streak} / ${state.lockStreakTarget} DAYS`;$("missions-label").textContent=p.totalMissions;$("rest-days-label").textContent=p.restDays;
  const canEdit=Store.canEditCalibration();
  $("lock-badge").textContent=canEdit?"EDIT UNLOCKED":`LOCKED (${Math.max(0,state.lockStreakTarget-p.streak)}D)`;
  $("open-calibration").disabled=!canEdit;
  for(const k of ["INT","STR","AGI","PER","WIS"]){$(`${k.toLowerCase()}-value`).textContent=p.attributes[k];$(`${k.toLowerCase()}-bar`).style.width=`${Math.min(100,p.attributes[k]/30*100)}%`;}
  $("shop-gold").textContent=`${p.gold} GOLD`;
  const stats=Store.getWeeklyStats();$("week-minutes").textContent=`${stats.minutes} min`;$("week-xp").textContent=`${stats.xp} XP`;$("week-completion").textContent=`${stats.completion}%`;
  const pending=state.quests.some(q=>q.doneDate!==Store.today());
  $("late-alert-banner").classList.toggle("hidden",!pending||p.penalty);
  $("penalty-banner").classList.toggle("hidden",!p.penalty);
  if(p.penaltyMessage)$("penalty-text").textContent=p.penaltyMessage;
  $("quest-date").textContent=new Date().toLocaleDateString("pt-BR",{weekday:"long",day:"2-digit",month:"long"}).toUpperCase();
  renderQuests(state,"daily-quest-preview");renderQuests(state,"daily-quest-list");renderEquipment();renderSkills(state);renderHistory(state);renderRewards(state);renderGoals(state);drawRadar(p.attributes);
}
export function showReward(reward){
  $("reward-summary").textContent=reward.summary;$("reward-xp").textContent=reward.xp;$("reward-attribute").textContent=reward.attribute;$("reward-gold").textContent=reward.gold;$("reward-insight").textContent=reward.insight;$("reward-next").textContent=reward.next;
  $("reward-modal").classList.remove("hidden");
}
export function hideReward(){$("reward-modal").classList.add("hidden");}
export function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600);}
export function navigate(view){document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.view===view));document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${view}`));}