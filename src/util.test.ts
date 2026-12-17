import { test } from 'node:test'
import assert from 'node:assert/strict'
import { currentSemester } from './util.ts'

test('학기 경계', () => {
  assert.equal(currentSemester(new Date(2026, 11, 17)), '2026-2')
  assert.equal(currentSemester(new Date(2027, 0, 10)), '2026-2') // 겨울방학은 지난 2학기
  assert.equal(currentSemester(new Date(2027, 2, 2)), '2027-1')
  assert.equal(currentSemester(new Date(2027, 7, 31)), '2027-1')
  assert.equal(currentSemester(new Date(2027, 8, 1)), '2027-2')
})
