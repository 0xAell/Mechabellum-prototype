# First-round formations

Compare one knight with a goblin squad at six legal anchors under three seeds. Run each of the 36 formations twice using the native reducer. The Ready button and automatic start must agree on enemy composition, time, winner and both remaining health values.

The simulator compiles into a temporary CommonJS directory for each run. The tracked `.sim-dist/package.json` also provides a CommonJS boundary for the existing simulation commands. The game captures at most four troop snapshots for its intermission panel. The final snapshot comes from combat before deployments reset. Buildings are excluded. The first and peak loss cues use actual troop HP lost per step, including units removed at zero health. An earlier tie wins. One frame can carry more than one cue.

Run `npm run test:jillclimb` to compare those cues with independent per-side HP totals across all 36 first-round formations. These specific samples have no buildings, healing or reinforcements. Each restored branch also chooses the worst moment for the player's side alone. The gameplay scenarios cover reinforcements separately. No hosting changes are required.

## Run the check

Use Node 24 from the repository root. Install the locked dependencies with `npm ci` first.

```sh
node tools/jillclimb/engine.mjs --setup
npm run replay:jillclimb
```

Setup verifies the JavaScript wrapper and Wasm from [OpenAI’s Jillclimb demo](https://jillclimb.openai.chatgpt.site/) by SHA-256. Replays use the verified cache offline. Set `JILLCLIMB_DIR` to use a directory containing the exact pinned pair. If either hash changes, stop and review both artifacts. Never commit the binaries or session snapshots.

## Try another decision

Choose `KNIGHT` or `GOBLIN` using `x`, `y`, `center` and `startingGold`. The candidate cannot see the seed or enemy response. This example varies the unit by row. Results list alternatives in the order in `choices`.

Save one JavaScript function expression in a separate file such as `../trial.js`.

```js
x => x.y < 25 ? 'KNIGHT' : 'GOBLIN'
```

Run `npm run replay:jillclimb -- --candidate ../trial.js`. Keep the policy hash and plan hash with the tested Git revision. Changed decisions are reported as differences. A bad action, a mismatched reference result or a resource failure exits nonzero.

Each decision starts from a fresh [Jillclimb](https://github.com/openai/jillclimb) checkpoint. The policy has no host callbacks. Only the trusted adapter and rule sources run in Node. The child process has a 20-second timeout per job and bounded output. The demo reports fuel on return, so the fuel check cannot interrupt a running instruction. Use reviewed local experiments only.
