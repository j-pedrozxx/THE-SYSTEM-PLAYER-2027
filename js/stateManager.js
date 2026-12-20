const STORAGE_KEY = "the-system-player-2027-v1";
const today = () => new Date().toISOString().slice(0,10);
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2,8)}`;

const seedState = () => ({
  version: 1,
  player: { name:"Senhor Pedro", title:"THE FUTURE BUILDER", level:1, xp:0, gold:0, attributes:{INT:1,STR:1,AGI:1,PER:1,WIS:1}, streak:0, lastActiveDate:null, totalMissions:0 },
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
    {id:"s-law",name:"Noções de Direito",domain:"study",level:1,xp:0,description:"Constituição e administração pública."},
    {id:"s-code",name:"Programação e desenvolvimento",domain:"code",level:1,xp:0,description:"Lógica, JavaScript, PHP, banco de dados e projetos."},
    {id:"s-career",name:"Empregabilidade",domain:"career",level:1,xp:0,description:"Currículo, entrevistas, portfólio e oportunidades."},
    {id:"s-health",name:"Saúde e condicionamento",domain:"health",level:1,xp:0,description:"Movimento, recuperação e hábitos sustentáveis."},
    {id:"s-finance",name:"Educação financeira",domain:"life",level:1,xp:0,description:"Orçamento, reserva, poupança e planejamento."}
  ],
  rewards:[
    {id:"r-break",name:"30 minutos de lazer",description:"Pausa consciente para jogar, assistir ou descansar.",cost:60,icon:"◷"},
    {id:"r-date",name:"Encontro simples a dois",description:"Reservar um momento especial com sua companheira.",cost:180,icon:"♡"},
    {id:"r-book",name:"Fundo para um livro",description:"Separar uma quantia real do orçamento para leitura.",cost:300,icon:"▤"},
    {id:"r-trip",name:"Contribuição para uma viagem",description:"Adicionar dinheiro real ao cofre de viagens.",cost:500,icon:"⌁"}
  ],
  history:[],
  achievements:[],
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
    history:Array.isArray(data.history)?data.history:[],
    achievements:Array.isArray(data.achievements)?data.achievements:[]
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
function addXP(amount){
  state.player.xp+=amount;
  let leveled=false;
  while(state.player.xp>=xpForNextLevel(state.player.level)){state.player.xp-=xpForNextLevel(state.player.level);state.player.level++;leveled=true;}
  return {leveled,level:state.player.level,rank:rankForLevel(state.player.level)};
}
function updateStreak(){
  const date=today(),last=state.player.lastActiveDate;
  if(last!==date){
    if(last){const diff=(new Date(date)-new Date(last))/(1000*60*60*24);state.player.streak=diff===1?state.player.streak+1:1;}
    else state.player.streak=1;
    state.player.lastActiveDate=date;
  }
}
function recordMission({topic,category,minutes,source="session"}){
  const rewardMap={study:{attr:"INT",mult:1.0},code:{attr:"INT",mult:1.15},health:{attr:"STR",mult:1.0},reading:{attr:"INT",mult:.85},career:{attr:"AGI",mult:1.0},personal:{attr:"WIS",mult:1.0},life:{attr:"WIS",mult:1.0}};
  const config=rewardMap[category]||rewardMap.personal;
  const xp=Math.max(5,Math.round(minutes*2*config.mult));
  const gold=Math.max(2,Math.round(minutes*.45));
  state.player.attributes[config.attr]+=Math.max(1,Math.floor(minutes/25));
  state.player.attributes.AGI+=source==="timer"?1:0;
  state.player.attributes.WIS+=1;
  const levelResult=addXP(xp);
  state.player.gold+=gold;
  state.player.totalMissions++;
  updateStreak();
  const entry={id:uid(),topic,category,minutes,xp,gold,attribute:config.attr,date:new Date().toISOString(),source};
  state.history.unshift(entry);
  updateSkillProgress(topic,category,xp);
  checkAchievements();
  notify();
  return {...entry,attributeGain:Math.max(1,Math.floor(minutes/25)),levelResult};
}
function updateSkillProgress(topic,category,xp){
  const domain=category==="reading"?"study":category==="personal"?"life":category;
  const skill=state.skills.find(s=>s.domain===domain && (s.name.toLowerCase().includes(topic.toLowerCase().split(" ")[0])||domain===category))||state.skills.find(s=>s.domain===domain);
  if(skill){skill.xp+=xp;while(skill.xp>=skill.level*250){skill.xp-=skill.level*250;skill.level++;}}
}
function completeQuest(id){
  const quest=state.quests.find(q=>q.id===id);
  if(!quest||quest.doneDate===today())return null;
  quest.doneDate=today();
  const result=recordMission({topic:quest.title,category:quest.category,minutes:Math.max(5,Math.round(quest.xp/2)),source:"daily-quest"});
  // Replace computed rewards with the quest's configured reward.
  state.player.gold+=Math.max(0,quest.gold-result.gold);
  const xpDifference=quest.xp-result.xp;
  if(xpDifference>0)addXP(xpDifference);
  else if(xpDifference<0)state.player.xp=Math.max(0,state.player.xp+xpDifference);
  const history=state.history[0];history.xp=quest.xp;history.gold=quest.gold;
  notify();
  return {...result,xp:quest.xp,gold:quest.gold,topic:quest.title};
}
function addQuest(title,category){state.quests.push({id:uid(),title,category,xp:30,gold:8,doneDate:null});notify();}
function addSkill(name,domain){state.skills.push({id:uid(),name,domain,level:1,xp:0,description:"Habilidade adicionada pelo jogador."});notify();}
function levelSkill(id){const s=state.skills.find(x=>x.id===id);if(!s)return false;if(state.player.gold<35)return false;state.player.gold-=35;s.xp+=50;while(s.xp>=s.level*250){s.xp-=s.level*250;s.level++;}notify();return true;}
function addReward(name,cost){state.rewards.push({id:uid(),name,description:"Recompensa personalizada pelo jogador.",cost:Number(cost),icon:"✧"});notify();}
function redeemReward(id){const r=state.rewards.find(x=>x.id===id);if(!r||state.player.gold<r.cost)return false;state.player.gold-=r.cost;state.history.unshift({id:uid(),topic:`Resgate: ${r.name}`,category:"reward",minutes:0,xp:0,gold:-r.cost,date:new Date().toISOString(),source:"reward"});notify();return true;}
function updateGoals(goals){state.goals={...state.goals,...goals};notify();}
function getWeeklyStats(){
  const since=new Date();since.setDate(since.getDate()-6);since.setHours(0,0,0,0);
  const rows=state.history.filter(h=>new Date(h.date)>=since&&h.category!=="reward");
  const minutes=rows.reduce((a,b)=>a+b.minutes,0),xp=rows.reduce((a,b)=>a+b.xp,0);
  const days=new Set(rows.map(r=>r.date.slice(0,10))).size;
  const completion=state.quests.length?Math.round(state.quests.filter(q=>q.doneDate===today()).length/state.quests.length*100):0;
  return {minutes,xp,days,completion,consistency:Math.round(days/7*100)};
}
function exportState(){return JSON.stringify(state,null,2);}
function resetAll(){state=seedState();notify();}
export const Store={getState,subscribe,recordMission,completeQuest,addQuest,addSkill,levelSkill,addReward,redeemReward,updateGoals,getWeeklyStats,exportState,resetAll,today,xpForNextLevel,rankForLevel};
