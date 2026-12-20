import {Store} from "./stateManager.js";
import {AudioEngine} from "./audioEngine.js";
import {buildReward} from "./rewardEngine.js";
import {render,showReward,hideReward,toast,navigate} from "./uiRenderer.js";
const $=id=>document.getElementById(id);
let timer=null,remaining=25*60,totalSeconds=25*60,selectedMinutes=25,paused=true,lastRewardNext="";
const state=Store.getState();
render(state);Store.subscribe(render);
AudioEngine.setVolume($("sfx-volume").value);AudioEngine.setVoice($("voice-toggle").checked);

function finishMission(topic,category,minutes,source){
  const entry=Store.recordMission({topic:topic||"Sessão de foco",category,minutes,source});
  const fresh=Store.getState(),reward=buildReward(entry,fresh);
  lastRewardNext=reward.next;showReward(reward);AudioEngine.tick();
  if(entry.levelResult.leveled){AudioEngine.levelUp();AudioEngine.speak(`Level up. Você alcançou o nível ${entry.levelResult.level}. Rank ${entry.levelResult.rank}.`);}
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
  totalSeconds=selectedMinutes*60;remaining=totalSeconds;updateTimer();
  $("timer-start").disabled=false;$("timer-pause").disabled=true;$("timer-pause").textContent="PAUSE";
}
function startTimer(){
  if(!paused){return;}
  const topic=$("session-topic").value.trim()||"Sessão de foco";
  const category=$("session-category").value;
  if(remaining<=0)setTimerMode(selectedMinutes);
  paused=false;$("timer-start").disabled=true;$("timer-pause").disabled=false;
  timer=setInterval(()=>{
    remaining--;updateTimer();
    if(remaining<=0){stopTimer();paused=true;$("timer-start").disabled=false;$("timer-pause").disabled=true;finishMission(topic,category,selectedMinutes,"timer");}
  },1000);
}
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.view)));
document.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.goto)));
$("voice-toggle").addEventListener("change",e=>AudioEngine.setVoice(e.target.checked));
$("sfx-volume").addEventListener("input",e=>AudioEngine.setVolume(e.target.value));
$("test-voice").addEventListener("click",()=>AudioEngine.test());
document.querySelectorAll(".mode-button").forEach(b=>b.addEventListener("click",()=>{
  document.querySelectorAll(".mode-button").forEach(x=>x.classList.remove("active"));b.classList.add("active");
  $("custom-duration-wrap").classList.toggle("hidden",b.dataset.minutes!=="custom");
  setTimerMode(b.dataset.minutes);
}));
$("custom-duration").addEventListener("change",()=>{if(document.querySelector('.mode-button[data-minutes="custom"]').classList.contains("active"))setTimerMode("custom");});
$("timer-start").addEventListener("click",startTimer);
$("timer-pause").addEventListener("click",()=>{
  if(paused){startTimer();$("timer-pause").textContent="PAUSE";}
  else{stopTimer();paused=true;$("timer-start").disabled=false;$("timer-pause").textContent="RESUME";}
});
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
  const skill=e.target.dataset.skill;if(skill){if(Store.levelSkill(skill)){AudioEngine.tick();toast("Skill node trained. -35 GOLD / +50 XP skill.");}else toast("Insufficient GOLD. You need 35.");}
  const redeem=e.target.dataset.redeem;if(redeem){if(Store.redeemReward(redeem)){AudioEngine.alert();toast("Reward redeemed. Honor your real-world commitment.");}else toast("Not enough GOLD.");}
});
$("reward-form").addEventListener("submit",e=>{e.preventDefault();Store.addReward($("reward-name").value.trim(),$("reward-cost").value);e.target.reset();toast("Reward created.");});
$("goal-form").addEventListener("submit",e=>{e.preventDefault();Store.updateGoals({savingsTarget:Number($("target-savings").value),incomeTarget:Number($("target-income").value),tripsTarget:Number($("target-trips").value),currentSavings:Number($("current-savings").value)});toast("2027 objectives updated.");});
["history-search","history-filter"].forEach(id=>$(id).addEventListener("input",()=>render(Store.getState())));
$("export-data").addEventListener("click",()=>{
  const blob=new Blob([Store.exportState()],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="the-system-player-2027-backup.json";a.click();URL.revokeObjectURL(url);toast("Backup exported.");
});
$("modal-close").addEventListener("click",hideReward);$("modal-continue").addEventListener("click",hideReward);
$("modal-chain").addEventListener("click",()=>{hideReward();navigate("quests");$("session-topic").focus();});
$("reward-modal").addEventListener("click",e=>{if(e.target.id==="reward-modal")hideReward();});
$("system-clock").textContent=new Date().toLocaleString("pt-BR",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
$("save-status").textContent="LOCAL SAVE ACTIVE · "+(navigator.storage?"PERSISTENCE AVAILABLE":"BROWSER STORAGE");
updateTimer();
AudioEngine.alert();
