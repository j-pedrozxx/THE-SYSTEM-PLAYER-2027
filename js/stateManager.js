const STORAGE_KEY = "the-system-player-2027-v2";
const today = () => new Date().toISOString().slice(0,10);
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;

export const EQUIPMENT_CATALOG = [
  { id:"eq-time", name:"Ampulheta do Foco", reqStreak:3, icon:"⧗", bonus:"+10% de bônus de XP e tempo em missões" },
  { id:"eq-content", name:"Lâmina da Eficiência", reqStreak:7, icon:"⚔", bonus:"-15% de conteúdo exigido em dias corridos" },
  { id:"eq-rest", name:"Capa do Descanso", reqStreak:14, icon:"☾", bonus:"+1 Dia de Folga protegido sem perder streak" },
  { id:"eq-shield", name:"Escudo da Patente", reqStreak:21, icon:"⛨", bonus:"Proteção contra rebaixamento e perda de moedas/XP" },
  { id:"eq-crown", name:"Coroa da Consistência", reqStreak:30, icon:"♛", bonus:"Libera edição do Sistema & +25% GOLD" }
];

const seedState = () => ({
  version: 2,
  calibrated: false,
  lockStreakTarget: 30,
  player: {
    name:"Senhor Pedro",
    title:"THE FUTURE BUILDER",
    directive:"Estudar, conquistar estabilidade profissional, cuidar da família, fortalecer seu relacionamento e preparar o futuro.",
    level:1, xp:0, gold:0,
    attributes:{INT:1,STR:1,AGI:1,PER:1,WIS:1},
    streak:0, lastActiveDate:null, totalMissions:0,
    penalty:false, penaltyMessage:"", restDays:0
  },
  goals:{ savingsTarget:10000, incomeTarget:2100, tripsTarget:2, currentSavings:0 },
  quests:[
    {id:"q-study",title:"Estudo focado — 30 minutos",category:"study",xp:45,gold:12,doneDate:null},
    {id:"q-health",title:"Movimentar o corpo — 15 minutos",category:"health",xp:30,gold:8,doneDate:null},
    {id:"q-reading",title:"Leitura — 10 minutos",category:"reading",xp:20,gold:6,doneDate:null},
    {id:"q-career",title:"Um passo pela carreira",category:"career",xp:25,gold:7,doneDate:null},
    {id:"q-plan",title:"Revisar prioridades do dia",category:"personal",xp:15,gold:5,doneDate:null}
  ],
  skills:[
    {id:"s-port",name:"Português para concursos",domain:"study",level:1,xp:0,description:"Interpretação, gramática e compreensão textual."},
    {id:"s-math",name:"Raciocínio lógico e matemática",domain:"study",level:1,xp:0,description:"Fundamentos quantitativos e resolução de questões."},
    {id:"s-it",name:"Informática",domain:"study",level:1,xp:0,description:"Sistemas, internet, segurança e ferramentas digitais."},
    {id:"s-code",name:"Programação e desenvolvimento",domain:"code",level:1,xp:0,description:"Lógica, JavaScript, PHP, banco de dados e projetos."},
    {id:"s-career",name:"Empregabilidade",domain:"career",level:1,xp:0,description:"Currículo, entrevistas, portfólio e oportunidades."},
    {id:"s-health",name:"Saúde e condicionamento",domain:"health",level:1,xp:0,description:"Movimento, recuperação e hábitos sustentáveis."}
  ],
  rewards:[
    {id:"r-break",name:"30 minutos de lazer",description:"Pausa consciente para jogar, assistir ou descansar.",cost:60,icon:"◷"},
    {id:"r-date",name:"Encontro simples a dois",description:"Reservar um momento especial com sua companheira.",cost:180,icon:"♡"},
    {id:"r-book",name:"Fundo para um livro",description:"Separar uma quantia real do orçamento para leitura.",cost:300,icon:"▤"},
    {id:"r-trip",name:"Contribuição para uma viagem",description:"Adicionar dinheiro real ao cofre de viagens.",cost:500,icon:"⌁"}
  ],
  history:[],
  createdAt:new Date().toISOString()
});

function normalizeState(data){
  const base=seedState();
  return {...base,...data,
    player:{...base.player,...data.player,attributes:{...base.player.attributes,...(data.player?.attributes||{})}},
    goals:{...base.goals,...data.goals},
    quests:Array.isArray(data.quests)?data.quests:base.quests,
    skills:Array.isArray(data.skills)?data.skills:base.skills,
    rewards:Array.isArray(data.rewards)?data.rewards:base.rewards,
    history:Array.isArray(data.history)?data.history:[]
  };
}
let state;
try { state=normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)||"null")||seedState()); }
catch { state=seedState(); }

const listeners=new Set();
function notify(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state));listeners.forEach(fn=>fn(state));}
function getState(){return structuredClone(state);}
function subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);}
function xpForNextLevel(level){return 500+(Math.max(0,level-1)*150);}
function rankForLevel(level){if(level>=50)return"S";if(level>=35)return"A";if(level>=22)return"B";if(level>=12)return"C";if(level>=5)return"D";return"E";}
function canEditCalibration(){return !state.calibrated || state.player.streak >= state.lockStreakTarget;}
function getEquipment(){return EQUIPMENT_CATALOG.map(eq=>({...eq,unlocked:state.player.streak>=eq.reqStreak}));}

function addXP(amount){
  state.player.xp+=amount;
  let leveled=false;
  while(state.player.xp>=xpForNextLevel(state.player.level)){
    state.player.xp-=xpForNextLevel(state.player.level);
    state.player.level++;
    leveled=true;
  }
  return {leveled,level:state.player.level,rank:rankForLevel(state.player.level)};
}
function updateStreak(){
  const date=today(),last=state.player.lastActiveDate;
  if(last!==date){
    if(last){const diff=(new Date(date)-new Date(last))/(1000*60*60*24);state.player.streak=diff===1?state.player.streak+1:1;}
    else state.player.streak=1;
    state.player.lastActiveDate=date;
  }
  if(state.player.streak>=14 && state.player.restDays===0) state.player.restDays=1;
}
function recordMission({topic,category,minutes,source="session",customAttr=null}){
  const rewardMap={study:{attr:"INT",mult:1.0},code:{attr:"INT",mult:1.15},health:{attr:"STR",mult:1.0},reading:{attr:"INT",mult:.85},career:{attr:"AGI",mult:1.0},personal:{attr:"WIS",mult:1.0},life:{attr:"WIS",mult:1.0},extra:{attr:"PER",mult:1.1}};
  const config=rewardMap[category]||rewardMap.personal;
  const timeBuff=state.player.streak>=3?1.10:1.0;
  const goldBuff=state.player.streak>=30?1.25:1.0;
  const xp=Math.max(5,Math.round(minutes*2*config.mult*timeBuff));
  const gold=Math.max(2,Math.round(minutes*.45*goldBuff));
  const attrKey=customAttr||config.attr;
  state.player.attributes[attrKey]+=Math.max(1,Math.floor(minutes/25));
  if(source==="timer")state.player.attributes.AGI+=1;
  state.player.attributes.WIS+=1;
  const levelResult=addXP(xp);
  state.player.gold+=gold;
  state.player.totalMissions++;
  updateStreak();
  const entry={id:uid(),topic,category,minutes,xp,gold,attribute:attrKey,date:new Date().toISOString(),source};
  state.history.unshift(entry);
  notify();
  return {...entry,attributeGain:Math.max(1,Math.floor(minutes/25)),levelResult};
}
function completeQuest(id){
  const quest=state.quests.find(q=>q.id===id);
  if(!quest||quest.doneDate===today())return null;
  quest.doneDate=today();
  const result=recordMission({topic:quest.title,category:quest.category,minutes:Math.max(5,Math.round(quest.xp/2)),source:"daily-quest"});
  return {...result,topic:quest.title};
}
function applyPenalty(){
  const p=state.player;
  p.penalty=true;
  if(p.streak>=21){
    p.penaltyMessage="O Escudo da Patente absorveu a perda de moedas, XP e rebaixamento hoje!";
    state.history.unshift({id:uid(),topic:"Punição bloqueada pelo Escudo",category:"penalty",minutes:0,xp:0,gold:0,date:new Date().toISOString(),source:"penalty"});
    notify();
    return {shielded:true,message:p.penaltyMessage};
  }
  const lostGold=Math.min(p.gold,40);
  const lostXp=Math.min(p.xp,60);
  p.gold-=lostGold;
  p.xp-=lostXp;
  p.streak=0;
  p.penaltyMessage=`Penalidade aplicada: -${lostGold} GOLD, -${lostXp} XP e streak zerado por atraso nas metas.`;
  state.history.unshift({id:uid(),topic:"Punição por atraso nas metas",category:"penalty",minutes:0,xp:-lostXp,gold:-lostGold,date:new Date().toISOString(),source:"penalty"});
  notify();
  return {shielded:false,message:p.penaltyMessage};
}
function recoverPenalty(){
  state.player.penalty=false;
  state.player.penaltyMessage="";
  state.player.streak=Math.max(1,state.player.streak);
  notify();
}
function simulateNextDay(){
  const allDone=state.quests.every(q=>q.doneDate===today());
  if(allDone){
    state.player.streak+=1;
    state.player.penalty=false;
    state.player.penaltyMessage="";
  }else if(state.player.restDays>0){
    state.player.restDays-=1;
  }else{
    applyPenalty();
  }
  state.quests.forEach(q=>q.doneDate=null);
  notify();
  return allDone;
}
function saveCalibration({name,title,directive}){
  state.player.name=name;
  state.player.title=title;
  state.player.directive=directive;
  state.calibrated=true;
  notify();
}
function addQuest(title,category){state.quests.push({id:uid(),title,category,xp:30,gold:8,doneDate:null});notify();}
function addSkill(name,domain){state.skills.push({id:uid(),name,domain,level:1,xp:0,description:"Habilidade adicionada pelo jogador."});notify();}
function levelSkill(id){const s=state.skills.find(x=>x.id===id);if(!s||state.player.gold<35)return false;state.player.gold-=35;s.xp+=50;while(s.xp>=s.level*250){s.xp-=s.level*250;s.level++;}notify();return true;}
function addReward(name,cost){state.rewards.push({id:uid(),name,description:"Recompensa personalizada pelo jogador.",cost:Number(cost),icon:"✧"});notify();}
function redeemReward(id){const r=state.rewards.find(x=>x.id===id);if(!r||state.player.gold<r.cost)return false;state.player.gold-=r.cost;state.history.unshift({id:uid(),topic:`Resgate: ${r.name}`,category:"reward",minutes:0,xp:0,gold:-r.cost,date:new Date().toISOString(),source:"reward"});notify();return true;}
function updateGoals(goals){if(!canEditCalibration())return false;state.goals={...state.goals,...goals};notify();return true;}
function getWeeklyStats(){
  const since=new Date();since.setDate(since.getDate()-6);since.setHours(0,0,0,0);
  const rows=state.history.filter(h=>new Date(h.date)>=since&&h.category!=="reward"&&h.category!=="penalty");
  const minutes=rows.reduce((a,b)=>a+b.minutes,0),xp=rows.reduce((a,b)=>a+Math.max(0,b.xp),0);
  const completion=state.quests.length?Math.round(state.quests.filter(q=>q.doneDate===today()).length/state.quests.length*100):0;
  return {minutes,xp,completion};
}
function buildDailyReport(){
  const p=state.player,rank=rankForLevel(p.level);
  const done=state.quests.filter(q=>q.doneDate===today()).length;
  const total=state.quests.length;
  const equips=getEquipment().filter(e=>e.unlocked).length;
  return `Relatório diário para ${p.name}. Nível ${p.level}, Rank ${rank}. Você concluiu ${done} de ${total} missões diárias. Seu streak atual é de ${p.streak} dias seguidos, com ${p.gold} moedas e ${equips} equipamentos ativos.`;
}
function exportState(){return JSON.stringify(state,null,2);}
export const Store={getState,subscribe,recordMission,completeQuest,applyPenalty,recoverPenalty,simulateNextDay,saveCalibration,canEditCalibration,getEquipment,addQuest,addSkill,levelSkill,addReward,redeemReward,updateGoals,getWeeklyStats,buildDailyReport,exportState,today,xpForNextLevel,rankForLevel};