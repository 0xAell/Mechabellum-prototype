// Use the same CommonJS simulator as test:sim, compiled afresh into a
// disposable directory so a stale battle build can never supply outcomes.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { comparePolicy } from './engine.mjs'

const require = createRequire(import.meta.url)
function compile() {
  const out = mkdtempSync(join(tmpdir(), 'formation-replay-'))
  try {
    execFileSync(
      process.execPath,
      [require.resolve('typescript/bin/tsc'), '-p', 'tsconfig.sim.json', '--outDir', out],
      { cwd: new URL('../../', import.meta.url), timeout: 90000 },
    )
    writeFileSync(join(out, 'package.json'), '{"type":"commonjs"}')
    const load = (name) => require(join(out, 'src/core/game/' + name + '.js'))
    return { ...load('initialState'), ...load('reducer'), ...load('../config/gameConfig') }
  } finally {
    rmSync(out, { recursive: true, force: true })
  }
}
const { createInitialGameState, gameReducer, GAME_CONFIG } = compile()
const seeds = [19, 1337, 8111]
const columns = [8, 30, 51]
const choices = ['KNIGHT', 'GOBLIN']
const inputs = []
for (const x of columns)
  for (const y of [22, 30])
    inputs.push({
      x,
      y,
      startingGold: createInitialGameState().gold,
      center: Math.floor(GAME_CONFIG.gridCols / 2),
    })
const policy = comparePolicy(inputs, choices, (x) => (Math.abs(x.x - x.center) < 10 ? 'KNIGHT' : 'GOBLIN'))
function play({ x, y }, unitType, rngSeed, manual) {
  let s = { ...createInitialGameState(), rngSeed }
  function act(action) {
    s = gameReducer(s, action)
  }
  act({ type: 'SELECT_UNIT', unitType })
  act({ type: 'PLACE_UNIT', cell: { x, y } })
  assert.equal(s.placementsUsedThisTurn, 1)
  assert.equal(s.deployments.length, unitType === 'KNIGHT' ? 1 : 6)
  assert.equal(s.gold, 0)
  act(manual ? { type: 'READY' } : { type: 'INTERMISSION_TICK', deltaMs: s.intermissionMsRemaining })
  assert.equal(s.phase, 'BATTLE')
  const enemies = s.enemyDeployments.map((u) => u.type)
  const { battleMaxTimeMs, simulationStepMs } = GAME_CONFIG
  for (let i = 0; s.phase === 'BATTLE'; i++) {
    assert.ok(i <= Math.ceil(battleMaxTimeMs / simulationStepMs) + 1)
    act({ type: 'TICK', deltaMs: simulationStepMs })
  }
  assert.equal(s.turn, 2)
  assert.equal(s.phase, 'INTERMISSION')
  assert.ok(['PLAYER', 'ENEMY', 'DRAW'].includes(s.result.winner))
  assert.ok(s.playerHp >= 0 && s.playerHp <= s.maxHp && s.enemyHp >= 0 && s.enemyHp <= s.maxHp)
  return { enemies, winner: s.result.winner, ms: s.battleTimeMs, playerHp: s.playerHp, enemyHp: s.enemyHp }
}
const outcomes = inputs.map((input, i) =>
  seeds.map((seed) => {
    const alternatives = choices.map((unit) => {
      const first = play(input, unit, seed, true)
      assert.deepEqual(first, play(input, unit, seed, false))
      return first
    })
    return { seed, alternatives, selected: alternatives[choices.indexOf(policy.actions[i])].winner }
  }),
)
assert.ok(outcomes.flat().some((x) => x.alternatives[0].winner !== x.alternatives[1].winner))
console.log(JSON.stringify({ inputs, choices, outcomes, policy }))
