# THE SYSTEM — PLAYER 2027

Aplicação web pessoal de gamificação da vida real. Feita com HTML, CSS e JavaScript ES Modules, sem bibliotecas de runtime.

## Executar

1. Extraia a pasta `the-system-player-2027`.
2. Abra a pasta no VS Code.
3. Inicie um servidor local. No VS Code, pode usar a extensão Live Server; alternativamente, com Python instalado, execute na pasta:
   ```bash
   python -m http.server 5500
   ```
4. Acesse `http://localhost:5500`.

Não abra `index.html` diretamente com `file://`: os módulos ES precisam de servidor local.

## O que já está configurado

- Jogador inicial: Senhor Pedro, título The Future Builder, nível 1 e Rank E.
- Atributos INT, STR, AGI, PER e WIS.
- Missões iniciais de estudo, saúde, leitura, carreira e planejamento.
- Árvore de habilidades inicial baseada em concursos, programação, carreira, saúde e educação financeira.
- Loja de recompensas simbólicas.
- Metas iniciais: R$ 10.000 guardados, renda mensal-alvo de R$ 2.100 e 2 viagens.
- Pomodoro de 25 min, Deep Work de 50 min e duração personalizada.
- Registro manual de sessões.
- Histórico pesquisável e exportação JSON.
- Salvamento local via `localStorage`.
- Efeitos sonoros sintetizados via Web Audio API e narrador via SpeechSynthesis.

## Regras de XP

O XP de uma sessão é calculado a partir da duração e da categoria. O ganho de atributo é direcionado conforme o domínio:
- Estudo, leitura e programação: INT.
- Saúde: STR.
- Carreira: AGI.
- Vida pessoal: WIS.
- Toda missão também reforça WIS; sessões do timer reforçam AGI.

Atributos e XP são indicadores de atividade registrada, não uma avaliação científica de inteligência, força ou personalidade.

Ranks:
- E: níveis 1–4
- D: níveis 5–11
- C: níveis 12–21
- B: níveis 22–34
- A: níveis 35–49
- S: nível 50+

## Áudio e voz

- O controle VOICE liga/desliga o narrador.
- O slider SFX controla o volume dos efeitos.
- O botão `◖))` testa a voz e o efeito de alerta.
- O navegador pode exigir uma interação do usuário antes de permitir áudio.
- As vozes disponíveis dependem do sistema operacional e do navegador. A fala usa `pt-BR` quando disponível.

## Personalizar insights

Edite `js/rewardEngine.js`. O objeto `insights` contém textos de aplicação prática e próxima micro-missão por categoria. Para criar categorias novas, inclua a chave correspondente e atualize as opções de `index.html`.

## Persistência e backend futuro

A camada de persistência está isolada em `js/stateManager.js`. Hoje ela usa `localStorage` e a chave `the-system-player-2027-v1`.

Para migrar para PHP/MySQL:
1. Crie endpoints REST, por exemplo `GET /api/player`, `POST /api/sessions`, `GET /api/sessions`, `POST /api/quests/complete` e `PATCH /api/goals`.
2. Substitua a leitura/escrita de `localStorage` por `fetch()` dentro de `stateManager.js`.
3. Mantenha a interface e os módulos de áudio/recompensa independentes da implementação do banco.
4. No servidor, valide duração, XP e gold; não confie nos valores enviados pelo navegador.
5. Use autenticação, HTTPS, prepared statements e autorização por usuário.

Modelo de tabelas sugerido:
- `users(id, name, created_at)`
- `player_stats(user_id, level, xp, gold, streak, last_active_date)`
- `attributes(user_id, code, value)`
- `quests(id, user_id, title, category, xp_reward, gold_reward, active)`
- `quest_completions(id, quest_id, user_id, completed_at)`
- `sessions(id, user_id, topic, category, minutes, xp, gold, created_at)`
- `skills(id, user_id, name, domain, level, xp)`
- `rewards(id, user_id, name, cost, description)`
- `redemptions(id, reward_id, user_id, redeemed_at)`
- `goals(user_id, savings_target, income_target, trips_target, current_savings)`

## Limites importantes

- Dados ficam neste navegador e neste dispositivo. Limpar dados do site pode apagá-los. Use Export JSON para manter backup.
- Não há sincronização entre dispositivos nem login nesta versão.
- O sistema não fornece estatísticas populacionais ou percentis inventados. O painel calcula consistência com base nos registros pessoais.
- O cronômetro precisa permanecer com a página aberta. Esta versão não envia notificações push.
- A loja usa GOLD simbólico; resgatar uma recompensa não movimenta dinheiro real.
- Datas e sequências usam o relógio local do dispositivo.

## Estrutura

```text
the-system-player-2027/
├── index.html
├── README.md
├── css/
│   └── styles.css
└── js/
    ├── app.js
    ├── audioEngine.js
    ├── rewardEngine.js
    ├── stateManager.js
    └── uiRenderer.js
```
