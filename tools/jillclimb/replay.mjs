// Use the same CommonJS simulator as test:sim, compiled afresh into a
// disposable directory so a stale battle build can never supply outcomes.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { comparePolicy, replay } from './engine.mjs'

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
const filmMode = process.argv.length === 3 && process.argv[2] === '--film'
const branches = []
const expected = []
const policy = comparePolicy(inputs, choices, (x) => (Math.abs(x.x - x.center) < 10 ? 'KNIGHT' : 'GOBLIN'), filmMode ? [] : process.argv.slice(2))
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
  // First-round formations have no buildings, regeneration or reinforcements.
  // This gives an independent HP conservation check for the selective recorder.
  const losses = []
  const totals = units => ['PLAYER', 'ENEMY'].map(team => units.reduce((sum, u) => sum + (u.team === team ? u.hp : 0), 0))
  for (let i = 0; s.phase === 'BATTLE'; i++) {
    assert.ok(i <= Math.ceil(battleMaxTimeMs / simulationStepMs) + 1)
    const before = totals(s.units)
    act({ type: 'TICK', deltaMs: simulationStepMs })
    const after = totals(s.phase === 'BATTLE' ? s.units : s.roundFilm.closing.units)
    if (before.some((hp, k) => hp !== after[k]))
      losses.push([s.battleTimeMs, before[0] - after[0], before[1] - after[1]])
  }
  const film = s.roundFilm
  assert.equal(film.closing.ms, s.battleTimeMs)
  for (const team of ['PLAYER', 'ENEMY'])
    assert.equal(film.closing.units.filter(u => u.team === team).length,
      s.lastRoundSummary[team === 'PLAYER' ? 'playerUnits' : 'enemyUnits'].reduce((sum, unit) => sum + unit.count, 0))
  if (manual && filmMode) {
    const friendly = losses.filter(step => step[1] > 0)
    const peak = friendly.slice().sort((a, b) => b[1] - a[1])[0]
    expected.push([[film.first?.ms ?? 0, film.peak?.ms ?? 0, film.peak?.loss ?? 0],
      [friendly[0]?.[0] ?? 0, peak?.[0] ?? 0, peak?.[1] ?? 0]])
    branches.push({ name: [x,y,unitType,rngSeed].join('/'), expr:'load(' + JSON.stringify(losses) + ')', then:'cut(true)' })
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
if (filmMode) {
  const setup = [
    'let tape=[];function load(t){if(tape.length)throw Error("stale film");tape=t;return cut(false)}',
    'function cut(ours){let first=0,at=0,peak=0;for(const step of tape){const n=step[1]+(ours?0:step[2]);if(n>peak){first=first||step[0];peak=n;at=step[0]}}return [first,at,peak]}'
  ]
  const result = replay({ setup, branches })
  assert.deepEqual(result, replay({ setup, branches }))
  assert.equal(result.rows.length, 36)
  result.rows.forEach(({value,next,name}, i) => assert.deepEqual([value,next],expected[i],name))
  console.log(JSON.stringify({films:branches.length, restored:result.rows.length, engine:result.engineHash, plan:result.planHash, fuel:result.totalFuel}))
} else console.log(JSON.stringify({ inputs, choices, outcomes, policy }))
