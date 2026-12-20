import {Store} from "./stateManager.js";
import {AudioEngine} from "./audioEngine.js";
import {buildReward,EXTRA_OPTIONS} from "./rewardEngine.js";
import {render,showReward,hideReward,toast,navigate} from "./uiRenderer.js";

const $=id=>document.getElementById(id);
let timer=null,remaining=25*60,selectedMinutes=25,paused=true;

function syncExtraMeasures(){
  const cat=$("extra-category").value;
  const meta=EXTRA_OPTIONS[cat]||EXTRA_OPTIONS.instrumento;
  $("extra-measure").innerHTML=meta.measures.map(m=>`<option value="${m}">${m}</option>`).join("");
}
function finishMission(topic,category,minutes,source,customAttr=null){
  const entry=Store.recordMission({topic:topic||"Sessão de foco",category,minutes,source,customAttr});
  const reward=buildReward(entry,Store.getState());
  showReward(reward);AudioEngine.tick();
  if(entry.levelResult.leveled){AudioEngine.levelUp();AudioEngine.speak(`Level up. Nível ${entry.levelResult.level}. Rank ${entry.levelResult.rank}.`);}
  else AudioEngine.speak(reward.voice);
}
function updateTimer(){
  $("timer-minutes").textContent=String(Math.floor(remaining/60)).padStart(2,"0");
  $("timer-seconds").textContent=String(remaining%60).padStart(2,"0");
}
function stopTimer(){if(timer){clearInterval(timer);timer=null;}}
function setTimerMode(value){
  stopTimer();paused=true;
  selectedMinutes=value==="custom"?Number($("custom-duration").value||30):Number(value);
  remaining=selectedMinutes*60;updateTimer();
  $("timer-start").disabled=false;$("timer-pause").disabled=true;$("timer-pause").textContent="PAUSE";
}
function startTimer(){
  if(!paused)return;
  const topic=$("session-topic").value.trim()||"Sessão de foco";
  const category=$("session-category").value;
  if(remaining<=0)setTimerMode(selectedMinutes);
  paused=false;$("timer-start").disabled=true;$("timer-pause").disabled=false;
  timer=setInterval(()=>{
    remaining--;updateTimer();
    if(remaining<=0){stopTimer();paused=true;$("timer-start").disabled=false;$("timer-pause").disabled=true;finishMission(topic,category,selectedMinutes,"timer");}
  },1000);
}
function openCalibration(){
  if(!Store.canEditCalibration()){AudioEngine.penalty();toast("Edição travada até completar 30 dias seguidos.");return;}
  const p=Store.getState().player;
  $("cal-name").value=p.name;$("cal-title").value=p.title;$("cal-directive").value=p.directive;
  $("calibration-modal").classList.remove("hidden");
}

const state=Store.getState();
syncExtraMeasures();render(state);Store.subscribe(render);
AudioEngine.setVolume($("sfx-volume").value);AudioEngine.setVoice($("voice-toggle").checked);
if(!state.calibrated)openCalibration();

$("extra-category").addEventListener("change",syncExtraMeasures);
$("extra-form").addEventListener("submit",e=>{
  e.preventDefault();
  const cat=$("extra-category").value,meta=EXTRA_OPTIONS[cat],measure=$("extra-measure").value,mins=Number($("extra-minutes").value)||30;
  finishMission(`${meta.label}: ${measure}`,"extra",mins,"extra",meta.attr);
  toast("Atividade extra registrada!");
});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.view)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
$("voice-toggle").addEventListener("change",e=>AudioEngine.setVoice(e.target.checked));
$("sfx-volume").addEventListener("input",e=>AudioEngine.setVolume(e.target.value));
$("test-voice").addEventListener("click",()=>AudioEngine.test());
$("daily-report-btn").addEventListener("click",()=>{const msg=Store.buildDailyReport();AudioEngine.alert();AudioEngine.speak(msg);toast("Reproduzindo relatório do dia.");});
$("open-calibration").addEventListener("click",openCalibration);
$("cal-close").addEventListener("click",()=>$("calibration-modal").classList.add("hidden"));
$("calibration-form").addEventListener("submit",e=>{
  e.preventDefault();
  Store.saveCalibration({name:$("cal-name").value.trim(),title:$("cal-title").value.trim(),directive:$("cal-directive").value.trim()});
  $("calibration-modal").classList.add("hidden");
  AudioEngine.levelUp();AudioEngine.speak("Configuração salva e travada por trinta dias seguidos.");
  toast("Configuração travada por 30 dias.");
});
$("simulate-penalty-btn").addEventListener("click",()=>{const r=Store.applyPenalty();AudioEngine.penalty();AudioEngine.speak(r.message);toast(r.message);});
$("recover-penalty-btn").addEventListener("click",()=>{Store.recoverPenalty();AudioEngine.alert();toast("Streak recuperado.");});
$("next-day-btn").addEventListener("click",()=>{
  const ok=Store.simulateNextDay();
  if(ok){AudioEngine.levelUp();AudioEngine.speak("Novo dia! Streak aumentado.");toast("Dia concluído! +1 streak.");}
  else{AudioEngine.penalty();AudioEngine.speak("Dia virado com pendências.");toast("Dia virado com pendências.");}
});
document.querySelectorAll(".mode-button").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".mode-button").forEach(x=>x.classList.remove("active"));b.classList.add("active");
  $("custom-duration-wrap").classList.toggle("hidden",b.dataset.minutes!=="custom");setTimerMode(b.dataset.minutes);
}));
$("custom-duration").addEventListener("change",()=>{if(document.querySelector('.mode-button[data-minutes="custom"]').classList.contains("active"))setTimerMode("custom");});
$("timer-start").addEventListener("click",startTimer);
$("timer-pause").addEventListener("click",()=>{if(paused){startTimer();$("timer-pause").textContent="PAUSE";}else{stopTimer();paused=true;$("timer-start").disabled=false;$("timer-pause").textContent="RESUME";}});
$("timer-reset").addEventListener("click",()=>{setTimerMode(String(selectedMinutes));toast("Timer reset.");});
$("manual-log-button").addEventListener("click",()=>{
  const topic=$("session-topic").value.trim(),category=$("session-category").value;
  const mins=Number(prompt("Quantos minutos você concluiu?",String(selectedMinutes)));
  if(!Number.isFinite(mins)||mins<1||mins>600){toast("Duração inválida.");return;}
  finishMission(topic||"Sessão registrada manualmente",category,Math.round(mins),"manual");
});
document.addEventListener("change",e=>{
  const id=e.target.dataset.quest;if(!id||!e.target.checked)return;
  const result=Store.completeQuest(id);
  if(result){const reward=buildReward(result,Store.getState());showReward(reward);AudioEngine.tick();AudioEngine.speak(reward.voice);toast("Daily quest cleared.");}
});
$("new-quest-form").addEventListener("submit",e=>{e.preventDefault();const title=$("new-quest-title").value.trim();if(!title)return;Store.addQuest(title,$("new-quest-category").value);e.target.reset();toast("New daily quest added.");});
$("skill-form").addEventListener("submit",e=>{e.preventDefault();Store.addSkill($("skill-name").value.trim(),$("skill-domain").value);e.target.reset();toast("Skill node created.");});
document.addEventListener("click",e=>{
  const skill=e.target.dataset.skill;if(skill){if(Store.levelSkill(skill)){AudioEngine.tick();toast("Skill node trained.");}else toast("Insufficient GOLD.");}
  const redeem=e.target.dataset.redeem;if(redeem){if(Store.redeemReward(redeem)){AudioEngine.alert();toast("Reward redeemed.");}else toast("Not enough GOLD.");}
});
$("reward-form").addEventListener("submit",e=>{e.preventDefault();Store.addReward($("reward-name").value.trim(),$("reward-cost").value);e.target.reset();toast("Reward created.");});
$("goal-form").addEventListener("submit",e=>{e.preventDefault();if(Store.updateGoals({savingsTarget:Number($("target-savings").value),incomeTarget:Number($("target-income").value),tripsTarget:Number($("target-trips").value),currentSavings:Number($("current-savings").value)}))toast("2027 objectives updated.");else toast("Edição travada por 30 dias.");});
["history-search","history-filter"].forEach(id=>$(id).addEventListener("input",()=>render(Store.getState())));
$("export-data").addEventListener("click",()=>{const blob=new Blob([Store.exportState()],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="the-system-player-2027-v2-backup.json";a.click();URL.revokeObjectURL(url);toast("Backup exported.");});
$("modal-close").addEventListener("click",hideReward);$("modal-continue").addEventListener("click",hideReward);
$("modal-chain").addEventListener("click",()=>{hideReward();navigate("quests");$("session-topic").focus();});
$("reward-modal").addEventListener("click",e=>{if(e.target.id==="reward-modal")hideReward();});
$("system-clock").textContent=new Date().toLocaleString("pt-BR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
updateTimer();