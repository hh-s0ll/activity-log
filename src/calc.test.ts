import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calc } from './calc.ts'

const base = { kind: 'fixed' as const, amount: 0, minutes: 0, hourly_rate: 0, taxed: false, tax_rate: 4.4, net_override: null }

test('상금 750,000원, 4.4% → 세금 33,000원', () => {
  assert.deepEqual(calc({ ...base, amount: 750000, taxed: true }), { gross: 750000, tax: 33000, net: 717000 })
})
test('세금 안 떼면 그대로', () => {
  assert.deepEqual(calc({ ...base, amount: 700000 }), { gross: 700000, tax: 0, net: 700000 })
})
test('10원 미만 버림', () => {
  assert.equal(calc({ ...base, amount: 123456, taxed: true }).tax, 5430) // 5432.06 → 5430
})
test('시간×시급: 80시간, 13시간 30분', () => {
  assert.equal(calc({ ...base, kind: 'hourly', minutes: 80 * 60, hourly_rate: 10320 }).gross, 825600)
  assert.equal(calc({ ...base, kind: 'hourly', minutes: 810, hourly_rate: 10320 }).gross, 139320)
})
test('실수령액 직접 입력 → 세금 역산', () => {
  assert.deepEqual(calc({ ...base, amount: 750000, taxed: true, net_override: 720000 }), { gross: 750000, tax: 30000, net: 720000 })
})
