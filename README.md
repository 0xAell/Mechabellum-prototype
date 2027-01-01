# Ashen Hallow · Early prototype

[**Try the prototype**](https://mechabellum-prototype.web.app) · [Play Ashen Hallow](https://0xaell.github.io/Ashen-Hallow/) · [Current source](https://github.com/0xAell/Ashen-Hallow)

Before Ashen Hallow had its eclipse, there was a smaller question. If the troops you placed last round stay on the field, where should the next recruit go?

This independent browser experiment took inspiration from *Mechabellum*. Place a unit, press **Ready** and watch the fight. When the field resets, your formation stays. Spend the next round’s income on reinforcements, upgrades or buildings.

[The change log](CHANGELOG.md) follows that idea through `0.0.41`. [Ashen Hallow](https://github.com/0xAell/Ashen-Hallow) carries it into a campaign with veterans and shareable challenges.

## One square too far

An archer at `(4, 10)` can already hit a knight at `(5, 9)`. The archer needs another 600 ms to shoot. Should it take a step?

[One of the regression tests](scripts/testGameplayScenarios.ts) advances the fight by 100 ms and checks that the archer holds its ground. [The battle simulation](src/core/game/simulateBattle.ts) runs without a browser, so a single bad step can be caught without replaying the match.

## Run locally

Use Node.js 22.12 or newer. Open the local address Vite prints.

```sh
npm ci
npm run dev
```

| Command | What it runs |
| --- | --- |
| `npm test` | Browser build and eight deterministic gameplay checks |
| `npm run test:sim` | Gameplay checks alone |
| `npm run sim` | A match in the terminal |
| `npm run sim:ai` | Two computer opponents playing each other |
| `npm run build:hosting` | A local static build in `hosting/` |

The browser uses ES modules. [A separate package scope](sim/package.json) lets Node run the CommonJS simulation output in `sim/dist/`.
