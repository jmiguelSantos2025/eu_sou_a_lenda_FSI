# Eu Sou a Lenda — sobreviva até o amanhecer

Jogo de sobrevivência 2D em pixel art (320x180) inspirado no livro *Eu Sou a Lenda*.
Uma fase contínua de ~9 minutos: explore de dia, colete recursos, elimine vampiros adormecidos,
reforce a casa ao entardecer e resista ao cerco noturno até o amanhecer.

## Rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
```

Build de produção:

```bash
npm run build
npm run preview
```

## Verificação

```bash
npm run verify   # typecheck + lint + testes + build
npm test         # Vitest (99 testes)
```

Smoke headless de navegador (opcional, valida o jogo real):

```bash
npm run build
npx playwright install chromium   # uma vez
npm run smoke:browser
```

O smoke sobe o `vite preview`, inicia o jogo no Chromium headless e valida dia, noite, onda,
barricada, combate, vitória e derrota sem erros de console.

## Dicas

- À noite, barrique as duas portas e as duas janelas da casa segura antes que os vampiros cheguem.
- Vampiros dormindo levam 1,5x de dano: mate-os de dia para reduzir o cerco.
- A pistola faz muito barulho e acorda a vizinhança; o taco é silencioso e forte.
- Madeira vem de caixas e de drops; guarde pelo menos 2 para as portas.
- A fome cai com o tempo; quando zera, a vida drena. Coma (F) antes de ficar faminto.
- Vampiros gigantes são mais lentos, mas têm muita vida e batem forte no fim da noite.


## Controles

| Ação | Teclado | Gamepad |
| --- | --- | --- |
| Mover | WASD / setas | Stick esquerdo |
| Atacar | Espaço / J | A |
| Interagir / barricar | E | X |
| Trocar arma | Q / Tab / 1-2-3 | B |
| Usar bandagem | H | Y |
| Comer | F | — |
| Ligar/desligar som | M | — |
| Iniciar / reiniciar | Enter | Start |

## Objetivo

- **Dia (4 min):** explore, colete munição/bandagem/comida/madeira, mate vampiros dormindo.
- **Entardecer (30 s):** alerta; volte para casa e barrique portas/janelas com madeira (E).
- **Noite (4,5 min):** vampiros acordados atacam em ondas; sobreviva.
- **Vitória:** chegar ao amanhecer. **Derrota:** vida chegar a zero.

## Estrutura

```
src/
  core/        EventBus, GameClock, ThreatDirector, A*, ruído, matemática, manifest
  components/  Health, Hunger, Hurtbox, Interactable, StateMachine
  data/        config, itens, armas, inimigos, dificuldade, mapa textual
  entities/    Player, Enemy, Pickup, Projectile, Barricade
  graphics/    arte procedural (pixel art gerada por código)
  scenes/      GameScene (loop principal)
  systems/     combate, colisão, spawner, barricadas
  ui/          HUD e telas de estado
tests/         lógica pura (relógio, A*, diretor, estados, dano, mapa, smoke)
```

Toda a arte é procedural; os efeitos sonoros usam Web Audio e a música de fundo fica em `public/music/terror.mp3`.
O áudio é liberado no primeiro clique ou tecla; `M` liga ou desliga.
A música é um arquivo externo: confirme a licença antes de redistribuir.

## Assets gratuitos e pendências

O jogo não depende de pacotes externos de arte ou som: sprites e efeitos sonoros são gerados
por código. Para substituições futuras, use fontes com licença explícita e registre a licença
do arquivo escolhido:

| Necessidade | Fonte sugerida | Licença |
| --- | --- | --- |
| Sons de interface, impacto e passos | [Kenney](https://kenney.nl/assets) | CC0 |
| Ambiente, loops e efeitos pontuais | [Freesound](https://freesound.org) | CC0 ou CC BY (verificar por arquivo) |
| Sprites, tiles e itens | [OpenGameArt](https://opengameart.org) | Variável (verificar por arquivo) |
| Música de fundo atual | `public/music/terror.mp3` | Confirmar antes de redistribuir |

Itens do livro ainda sem sprite ou efeito próprio: **alho**, **espelho** e **estaca**.
