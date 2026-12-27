// PeerMend staging adapter. Import this module on the authorized caller site.
// Call observeRead once before running an existing Cognizant Engine.
// The original registry retains its schema checks and approval logic.
// Only copy selected non-sensitive output fields in your project() function.
export function observeRead(engine, { caller, peer, action, project, onReceipt }) {
  const registry = engine.actions
  const original = registry.execute
  if (
    typeof project !== 'function' ||
    typeof onReceipt !== 'function' ||
    new URL(caller).origin !== location.origin
  )
    throw Error('Supply the caller network on this origin, project and onReceipt.')
  const capture = async function (plan, ...rest) {
    const receipt = await original.call(this, plan, ...rest)
    for (const [index, row] of (receipt ?? []).entries()) {
      const entry = plan[index]?.entry
      if (
        entry?.effect !== 'read' ||
        entry.name !== action ||
        entry.base + '/' + entry.network !== peer ||
        row.status !== 'succeeded' ||
        row.action !== entry.ref
      )
        continue
      try {
        const result = project(structuredClone(row.result))
        onReceipt({
          version: 1,
          caller,
          peer,
          action,
          effect: 'read',
          requestId: row.requestId,
          status: row.status,
          result,
        })
      } catch {
        console.warn('PeerMend skipped one receipt. Check the result projection.')
      }
    }
    return receipt
  }
  registry.execute = capture
  return () => {
    if (registry.execute === capture) registry.execute = original
  }
}
