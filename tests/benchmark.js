// Compare the original full-scan stage lookup with the current index, including
// its initial construction. Run from the project root with jsc tests/benchmark.js.
load('tests/model.js')
const batches = Array.from({length:300}, (_,i)=>({id:'b'+i,type:'batch'}))
const log = batches.flatMap(batch => Array.from({length:20}, (_,i)=>({
  id:batch.id+'-'+i,type:'entry',batch:batch.id,date:'2026-01-'+String(i+1).padStart(2,'0'),
  updated:i,stage:stages[i%stages.length]
})))
const readings = Array.from({length:8000}, (_,i)=>({...other,id:'r'+i,updated:i}))
const fixture = [...batches, ...log, ...readings]
function scan(batch) {
  return rows.filter(r=>r.type==='entry')
    .sort((a,b)=>b.date.localeCompare(a.date)||b.updated-a.updated)
    .find(entry=>entry.batch===batch.id).stage
}
function median(lookup) {
  const times = []
  for (let run=0; run<5; run++) {
    rows = fixture.slice()
    const start = Date.now()
    const result = batches.map(lookup)
    times.push(Date.now()-start)
    assert(result.every(s=>s===stages[19%stages.length]),'stage mismatch')
  }
  return times.sort((a,b)=>a-b)[2]
}
print('Median of five runs, 300 batches, 6,000 entries, 8,000 readings')
print('Full scan: '+median(scan)+' ms. Cold index: '+median(stage)+' ms.')
