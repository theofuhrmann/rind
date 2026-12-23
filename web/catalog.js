// Build one set of indexes per journal snapshot. Lists are newest first.
function catalogFor(records) {
  const byId = new Map()
  const byType = new Map()
  const byBatch = new Map()
  for (const row of records) {
    if (row.type === 'deleted') continue
    byId.set(row.id, row)
    if (!byType.has(row.type)) byType.set(row.type, [])
    byType.get(row.type).push(row)
  }
  for (const list of byType.values()) {
    list.sort((a, b) => (b.date || '').localeCompare(a.date || '') ||
      b.updated - a.updated || a.id.localeCompare(b.id))
    for (const row of list) {
      if (!row.batch) continue
      const key = row.type + ':' + row.batch
      if (!byBatch.has(key)) byBatch.set(key, [])
      byBatch.get(key).push(row)
    }
  }
  return {records, byId, byType, byBatch}
}

let cachedCatalog
function catalog() {
  if (cachedCatalog?.records !== rows) cachedCatalog = catalogFor(rows)
  return cachedCatalog
}

const all = type => catalog().byType.get(type) || []
const find = id => catalog().byId.get(id)
const related = (type, id) => catalog().byBatch.get(type + ':' + id) || []
const stage = batch => related('entry', batch.id)[0]?.stage || stages[0]
