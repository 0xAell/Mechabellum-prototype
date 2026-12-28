# Ashen Hallow · Early prototype

[**Play Ashen Hallow**](https://0xaell.github.io/Ashen-Hallow/) · [Current source](https://github.com/0xAell/Ashen-Hallow) · [Try the original prototype](https://mechabellum-prototype.web.app)

Before Ashen Hallow had its eclipse, there was a smaller question. If the troops you placed last round stay on the field, where should the next recruit go?

This independent browser experiment took inspiration from *Mechabellum*. Set up a formation, let the fight play out, then spend the next round’s income on reinforcements, upgrades or buildings. [Ashen Hallow](https://github.com/0xAell/Ashen-Hallow) developed that idea into a campaign with veterans and shareable challenges.

## Inside the prototype

The [change log](CHANGELOG.md) follows the experiment through `0.0.41`. The TypeScript simulation can run without a browser, so a change to enemy placement or a building rule can be checked separately from the presentation.

## Features

- Grid-based autobattler combat with a prep-to-battle round loop
- Formation review at the end of a round. Jump to first contact, peak troop HP loss or the final positions. Turn off Auto zoom to see the whole field.
- Persistent player deployment between rounds
- Unit unlocks, XP gain, and upgrade progression
- Buildings such as income and spawn structures
- AI-controlled enemy deployments and a mobile AI showcase mode
- Audio controls with music and battle SFX
- Versioned snapshots and changelog tracking for prototype evolution
- Firebase-ready hosting pipeline for static deployment

## Run locally

Use Node.js 22.12 or newer and npm.

```bash
npm ci
npm run dev
```

### Production build

```bash
npm run build
```

## Regression Tests

Build the project and run the deterministic gameplay checks.

```bash
npm test
```

This covers the enemy mirror-avoidance flow, AI loan opening behavior, building slot rules, and diagonal in-range cooldown holds.

## Simulation Scripts

[Jillclimb replay · First-round formations](tools/jillclimb/README.md)

Run a match or let two computer players face each other.

```bash
npm run sim
npm run sim:ai
```

## Deployment

Firebase deploy output is generated into `hosting/`.

```bash
npm run build:hosting
npx firebase login
npx firebase deploy --only hosting --project mechabellum-prototype
```

The original Firebase deployment keeps its project ID on [web.app](https://mechabellum-prototype.web.app) and [firebaseapp.com](https://mechabellum-prototype.firebaseapp.com).

## Project Structure

- `src/` application source
- `public/` static assets copied into builds
- `scripts/` build and simulation utilities
- `study/` reference material and research notes
- `hosting/` generated Firebase deploy output
