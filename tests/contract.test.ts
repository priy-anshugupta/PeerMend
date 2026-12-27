import { it, expect, describe } from 'vitest'
import { evaluate, preview, comparable, groundedAnswer, type Run } from '../src/core'
import { mayReview } from '../src/review-policy'

describe('Read-only AI advice', () => {
  const data = {
    read_case: {},
    read_verdict: { verdict: 'Policy conflict' },
    read_evidence: [{ id: 'E2' }],
    compare_release: {},
    list_candidates: [],
    preview_candidate: {},
  }
  it('accepts a supported explanation', () => {
    const text = 'The policy denied this origin (E2).'
    expect(groundedAnswer('What failed?', text, data)).toBe(text)
  })
  it('rejects unsupported citations and publication claims', () => {
    expect(groundedAnswer('Why?', 'Read E5', data)).toContain('unavailable evidence')
    expect(groundedAnswer('Why?', 'I have deployed a repair', data)).toContain('no changes')
  })
  it('withholds unsupported review advice', () => {
    expect(groundedAnswer('Why?', 'policy E2 REVIEW', data)).toContain('No eligible')
    expect(groundedAnswer('How do I fix this?', 'Try a different target', data)).toContain(
      'No eligible',
    )
    expect(mayReview(['invented'])).toBe(false)
    expect(mayReview(['R1', 'binding'])).toBe(false)
    expect(mayReview(['binding'])).toBe(true)
  })
})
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
  const before = {
    id: '1',
    mode: 'scripted',
    revision: 'rev',
    hash: 'h',
    peer: 'p',
    caller: 'c',
  } as Run
  const after = { ...before, id: '2' }
  expect(comparable(after, before)).toBe(true)
  for (const field of ['revision', 'hash', 'mode', 'peer', 'caller'])
    expect(comparable({ ...after, [field]: 'other' }, before)).toBe(false)
  expect(comparable(before, before)).toBe(false)
})
