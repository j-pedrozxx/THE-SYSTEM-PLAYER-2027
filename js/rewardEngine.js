const insights={
 study:{application:"O estudo deliberado fortalece sua capacidade de compreender conteúdos, resolver questões e recuperar informações. Registre o conceito aprendido e teste-o sem consultar o material.",next:"Resolva 5 questões sobre o assunto estudado e anote por que errou cada uma.",knowledge:"Conhecimento consolidado por prática ativa."},
 code:{application:"Você está desenvolvendo repertório técnico. Transforme o conceito em uma pequena funcionalidade, teste o comportamento e registre o código em um projeto versionado.",next:"Implemente um exemplo pequeno e salve a evolução no Git.",knowledge:"Capacidade técnica ampliada por prática."},
 health:{application:"A atividade física contribui para condicionamento, disposição e saúde ao longo do tempo. A regularidade e a recuperação importam mais que exagerar em um único dia.",next:"Planeje a próxima sessão e respeite sua recuperação.",knowledge:"Hábito de saúde reforçado."},
 reading:{application:"A leitura amplia repertório e compreensão. Para transformar leitura em conhecimento utilizável, escreva um resumo curto com suas próprias palavras.",next:"Escreva três ideias principais e uma aplicação prática.",knowledge:"Compreensão e repertório ampliados."},
 career:{application:"Ações de carreira acumulam evidências de empregabilidade. Um currículo atualizado, um projeto demonstrável ou uma candidatura bem preparada pode abrir oportunidades concretas.",next:"Faça uma melhoria verificável no currículo ou pesquise uma vaga compatível.",knowledge:"Capital profissional desenvolvido."},
 personal:{application:"Planejamento e reflexão ajudam a transformar intenção em execução. Uma decisão clara reduz atrito para a próxima ação.",next:"Defina a primeira ação pequena do próximo objetivo.",knowledge:"Autogestão fortalecida."},
 life:{application:"A organização financeira e pessoal aumenta sua capacidade de tomar decisões com menos improviso.",next:"Registre uma despesa ou revise uma meta do mês.",knowledge:"Autonomia prática fortalecida."}
};
export function buildReward(entry,state){
  const data=insights[entry.category]||insights.personal;
  const minutes=entry.minutes;
  const streak=state.player.streak;
  return {
    summary:`${entry.topic} concluído por ${minutes} minuto(s). Você registrou uma atividade real em ${new Date(entry.date).toLocaleString("pt-BR")}. ${data.knowledge}`,
    xp:`+${entry.xp} XP`,
    attribute:`+${entry.attributeGain||1} ${entry.attribute||"WIS"}`,
    gold:`+${entry.gold} GOLD`,
    insight:data.application,
    next:data.next,
    voice:`Missão concluída. ${entry.topic}. ${minutes} minutos registrados. Você ganhou ${entry.xp} pontos de experiência e ${entry.gold} créditos. Sequência atual: ${streak} dias. ${data.knowledge}`
  };
}
export function rewardForQuest(quest){return {xp:quest.xp,gold:quest.gold};}
