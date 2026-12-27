import { it, expect, describe } from 'vitest'
import { evaluate, preview, comparable, type Run } from '../src/core'
const read = { id: 'r', status: 'succeeded', zone: 'A', currency: 'INR', feeMinor: 4900 }
const good = {
  allowed: true,
  loaded: true,
  called: true,
  completed: true,
  reads: [read],
  missing: false,
}
describe('One authorized, successful matching read', () => {
  it('accepts the exact contract', () => expect(evaluate(good, false, 'scripted')).toBe('Passed'))
  it('requires explicit manifest evidence before diagnosing', () => {
    const facts = { ...good, loaded: false, missing: true, reads: [] }
    expect(evaluate(facts, false, 'scripted')).toBe('Unreadable resource')
    expect(evaluate(facts, true, 'scripted')).toBe('Missing network')
  })
  it.each([{ feeMinor: 49 }, { zone: 'B' }, { currency: 'USD' }, { feeMinor: null }])(
    'rejects a wrong result %o',
    (bad) =>
      expect(evaluate({ ...good, reads: [{ ...read, ...bad }] }, false, 'scripted')).toBe(
        'Amount mismatch',
      ),
  )
  it.each([
    { allowed: false },
    { called: false },
    { loaded: false },
    { available: false },
    { completed: false },
    { reads: [] },
    { reads: [read, read] },
    { error: true },
    { toolFailed: true },
    { reads: [{ ...read, status: 'unknown' }] },
  ])('cannot pass without supporting evidence %o', (bad) =>
    expect(evaluate({ ...good, ...bad }, false, 'scripted')).not.toBe('Passed'),
  )
})
it('edits only the reviewed pointer and never changes the original', () => {
  const peer = 'https://peer.example'
  const original = { version: 1, networks: { shop: { delivery: peer + '/quote_v1' } } }
  expect(preview(original, peer).networks.shop.delivery).toBe(peer + '/quote_v2')
  expect(original.networks.shop.delivery).toBe(peer + '/quote_v1')
  expect(() => preview(original, peer + 'x')).toThrow()
  expect(() => preview({ ...original, newField: true }, peer)).toThrow()
})
it('rejects stale or mismatched comparisons', () => {
  const before = { id: '1', mode: 'scripted', revision: 'rev', hash: 'h', peer: 'p', caller: 'c' } as Run
  const after = { ...before, id: '2' }
  expect(comparable(after, before)).toBe(true)
  for (const field of ['revision', 'hash', 'mode', 'peer', 'caller'])
    expect(comparable({ ...after, [field]: 'other' }, before)).toBe(false)
  expect(comparable(before, before)).toBe(false)
})
