const test = require('node:test')
const assert = require('node:assert/strict')
const World = require('../dist/world.js')

function advance(world, seconds) {
  for (let i = 0; i < seconds * 30; i++) world.step()
}

test('seeded runs agree and population balances after two minutes', () => {
  const a = new World()
  const b = new World()
  advance(a, 120)
  advance(b, 120)
  assert.deepEqual(a, b)
  assert.ok(a.births > 0 && a.deaths > 0)
  assert.equal(a.life.length, 18 + a.births - a.deaths)
})

test('food grows without organisms and respects capacity', () => {
  const w = new World(47, 0)
  advance(w, 1)
  assert.equal(w.food.length, 215)
  advance(w, 70)
  assert.equal(w.food.length, 550)
  assert.equal(w.life.length, 0)
})

test('a meal across the boundary triggers equal division', () => {
  const w = new World(47, 0)
  w.food = []
  w.add(999, 50, 100)
  w.grow(1, 50)
  w.step()
  assert.equal(w.meals, 1)
  assert.equal(w.life.length, 2)
  assert.equal(w.life[0].cells[0].energy, w.life[1].cells[0].energy)
  assert.equal(w.life[1].gen, 2)
})

test('without food a cell eventually starves', () => {
  const w = new World(47, 1)
  w.food = []
  w.rate = 0
  advance(w, 22)
  assert.equal(w.deaths, 1)
  assert.equal(w.life.length, 0)
})

function encounter() {
  const w = new World(47, 0)
  w.food = []
  w.rate = 0
  w.add(999, 50)
  w.add(1, 50)
  const [a, b] = w.life
  a.genes = {speed: 2, sight: 4}
  b.genes = {speed: 5, sight: 4}
  w.tick = 90
  return w
}

test('trade across the seam swaps a trait without a birth and charges both cells', () => {
  const w = encounter()
  w.step()
  w.step()
  w.step()
  assert.equal(w.trades, 1)
  assert.equal(w.births, 0)
  assert.deepEqual(w.life.map(o => o.genes.speed), [5, 2])
  assert.ok(w.life.every(o => o.cells[0].energy < 60 && o.cells[0].energy > 59))
  w.trade()
  assert.equal(w.trades, 1)
})

test('identical, depleted or distant partners do not exchange', () => {
  for (const change of [b => b.genes.speed = 2, b => b.cells[0].energy = 11, b => b.cells[0].x = 300]) {
    const w = encounter()
    change(w.life[1])
    w.trade()
    assert.equal(w.trades, 0)
  }
})

test('exchange can be switched off independently of division', () => {
  const w = new World()
  w.exchangeEnabled = false
  advance(w, 30)
  assert.equal(w.trades, 0)
  assert.ok(w.births > 0)
})

test('offspring inherit the post-trade genome by value with bounded mutation', () => {
  const w = encounter()
  w.trade()
  const a = w.life[0]
  a.cells[0].energy = 114
  w.step()
  const child = w.life[2]
  assert.notEqual(child.genes, a.genes)
  for (const key of ['speed', 'sight']) {
    assert.ok(Math.abs(child.genes[key] - a.genes[key]) <= 1)
    assert.ok(child.genes[key] >= 1 && child.genes[key] <= 5)
  }
})
