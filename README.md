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
npm test         # Vitest
```

## Controles

| Ação | Teclado | Gamepad |
| --- | --- | --- |
| Mover | WASD / setas | Stick esquerdo |
| Atacar | Espaço / J | A |
| Interagir / barricar | E | X |
| Trocar arma | Q / Tab / 1-2-3 | B |
| Usar bandagem | H | Y |
| Comer | F | — |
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
  components/  Health, Hurtbox, Interactable, StateMachine
  data/        config, itens, armas, inimigos, dificuldade, mapa textual
  entities/    Player, Enemy, Pickup, Projectile, Barricade
  graphics/    arte procedural (pixel art gerada por código)
  scenes/      GameScene (loop principal)
  systems/     combate, colisão, spawner, barricadas
  ui/          HUD e telas de estado
tests/         lógica pura (relógio, A*, diretor, estados, dano, mapa, smoke)
```

Toda a arte é procedural; `assets/` é opcional e nunca versionado. Sem áudio.
