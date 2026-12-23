// Each edit publishes a new array. Never mutate individual records in place.
let database, revision = 0, rows = [], demo = false

function upgradeJournal(db, transaction) {
  const meta = db.objectStoreNames.contains('journal')
    ? transaction.objectStore('journal')
    : db.createObjectStore('journal')
  const records = db.createObjectStore('records', {keyPath: 'id'})
  const previous = meta.get('current')
  previous.onsuccess = () => {
    if (!previous.result) return
    // Migration and removal of the old snapshot share one upgrade transaction.
    for (const row of validate(previous.result.rows)) records.add(row)
    meta.put(previous.result.revision, 'revision')
    meta.delete('current')
  }
}

function openJournal() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('rind-v1', 2)
    request.onupgradeneeded = () => upgradeJournal(request.result, request.transaction)
    request.onblocked = () => {
      $('main').textContent = 'Close other Rind tabs to finish upgrading your journal.'
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      database = request.result
      database.onversionchange = () => database.close()
      const tx = database.transaction(['journal', 'records'])
      const version = tx.objectStore('journal').get('revision')
      const entries = tx.objectStore('records').getAll()
      tx.onabort = () => reject(tx.error)
      tx.oncomplete = () => {
        revision = version.result || 0
        demo = !revision
        rows = demo ? samples() : entries.result
        resolve()
      }
    }
  })
}

function changedRecords(previous, next) {
  // Deletions are tombstones, so a valid merge never drops an ID.
  const byId = new Map(previous.map(row => [row.id, row]))
  const changes = []
  for (const record of next) {
    if (record !== byId.get(record.id)) changes.push(record)
    byId.delete(record.id)
  }
  if (byId.size || next.length > 50000) throw Error('Invalid journal update.')
  return validate(changes)
}

async function persist(next) {
  const changes = changedRecords(demo ? [] : rows, next)
  const expected = revision
  await new Promise((resolve, reject) => {
    const tx = database.transaction(['journal', 'records'], 'readwrite')
    const meta = tx.objectStore('journal')
    const records = tx.objectStore('records')
    const read = meta.get('revision')
    read.onsuccess = () => {
      if ((read.result || 0) !== expected) return tx.abort()
      for (const record of changes) records.put(record)
      meta.put(expected + 1, 'revision')
    }
    tx.onabort = () => reject(tx.error || Error('Another tab saved changes. Reload before continuing.'))
    tx.oncomplete = resolve
  })
  rows = next
  revision = expected + 1
  demo = false
}

const ready = openJournal()
