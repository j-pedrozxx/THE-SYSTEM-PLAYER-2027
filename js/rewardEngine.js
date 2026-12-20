export const EXTRA_OPTIONS={
  instrumento:{label:"Instrumento Musical",category:"reading",attr:"PER",measures:["Acordes básicos","Treino de ritmo/metrônomo","Música completa tocada","Improviso / ouvido"]},
  desenho:{label:"Desenho / Ilustração",category:"personal",attr:"PER",measures:["Esboço rápido","Estudo de luz e sombra","Arte finalizada","Design de personagem/objeto"]},
  cubo:{label:"Cubo Mágico",category:"code",attr:"AGI",measures:["Resolvido abaixo de 3 min","Resolvido abaixo de 2 min","Resolvido abaixo de 1 min","Recorde pessoal batido"]},
  corrida:{label:"Corrida / Caminhada",category:"health",attr:"STR",measures:["2 km concluídos","5 km concluídos","8 km concluídos","10 km ou mais"]},
  leitura:{label:"Leitura de Livro",category:"reading",attr:"INT",measures:["10 páginas lidas","25 páginas lidas","1 capítulo completo","Livro finalizado"]},
  idioma:{label:"Prática de Idioma",category:"study",attr:"INT",measures:["Vocabulário / flashcards","Escuta ativa","Leitura em outro idioma","Conversação real"]}
};

const insights={
 study:{application:"O estudo deliberado fortalece sua capacidade de compreender conteúdos e resolver questões.",next:"Resolva 5 questões sobre o assunto estudado.",knowledge:"Conhecimento consolidado por prática ativa."},
 code:{application:"Você está desenvolvendo repertório técnico. Transforme o conceito em uma pequena funcionalidade.",next:"Implemente um exemplo pequeno e salve no Git.",knowledge:"Capacidade técnica ampliada."},
 health:{application:"A atividade física sustenta energia, disposição e saúde ao longo do tempo.",next:"Planeje a próxima sessão e hidrate-se bem.",knowledge:"Hábito de saúde reforçado."},
 reading:{application:"A leitura amplia repertório e compreensão para decisões melhores.",next:"Anote três ideias principais do que praticou.",knowledge:"Repertório ampliado."},
 career:{application:"Ações de carreira acumulam evidências concretas de evolução profissional.",next:"Faça uma melhoria verificável no portfólio ou currículo.",knowledge:"Capital profissional desenvolvido."},
 personal:{application:"Disciplina fora do planejado constrói criatividade e consistência.",next:"Defina a próxima micro-ação simples.",knowledge:"Autogestão fortalecida."},
 life:{application:"Organização pessoal reduz improviso e melhora o controle da rotina.",next:"Revise suas prioridades de amanhã.",knowledge:"Autonomia prática fortalecida."},
 extra:{application:"Habilidades extras expandem sua mente, disciplina e repertório fora da rotina principal.",next:"Repita uma sessão curta amanhã para consolidar o avanço.",knowledge:"Evolução extra registrada com sucesso."}
};

export function buildReward(entry,state){
  const data=insights[entry.category]||insights.personal;
  const streak=state.player.streak;
  return {
    summary:`${entry.topic} concluído por ${entry.minutes} minuto(s). ${data.knowledge}`,
    xp:`+${entry.xp} XP`,
    attribute:`+${entry.attributeGain||1} ${entry.attribute||"WIS"}`,
    gold:`+${entry.gold} GOLD`,
    insight:data.application,
    next:data.next,
    voice:`Missão concluída. ${entry.topic}. ${entry.minutes} minutos registrados. Você ganhou ${entry.xp} de experiência e ${entry.gold} moedas. Sequência atual: ${streak} dias.`
  };
}