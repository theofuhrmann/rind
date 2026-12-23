// Run the same pure-model checks under Node or macOS JavaScriptCore.
const {readFileSync, existsSync} = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')

function load(path) {
  return vm.runInContext(readFileSync(path, 'utf8'), context, {filename: path})
}
const context = vm.createContext({load, print: console.log})
load(process.argv.includes('--benchmark') ? 'tests/benchmark.js' : 'tests/model.js')

const scope = 'https://example.org/projects/rind/'
const handlers = {}
const worker = vm.createContext({
  URL, Request,
  self: {
    registration: {scope},
    addEventListener(name, fn) { handlers[name] = fn }
  }
})
vm.runInContext(readFileSync('web/sw.js','utf8'), worker)
const cached = vm.runInContext('[...shell]', worker)
for (const url of cached) {
  assert(url.startsWith(scope), 'cache escaped project scope')
  assert(existsSync('web/' + url.slice(scope.length)), 'missing asset: ' + url)
}
for (const html of ['index.html', 'taste.html']) {
  for (const match of readFileSync('web/' + html,'utf8').matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert(cached.includes(scope + match[1]), 'asset missing offline: ' + match[1])
  }
}
for (const path of ['vault', '../index.html', 'journal.rind']) {
  handlers.fetch({
    request: new Request(new URL(path,scope)),
    respondWith() { assert.fail('unexpected caching: ' + path) }
  })
}
const manifest = JSON.parse(readFileSync('web/manifest.webmanifest','utf8'))
for (const path of [manifest.start_url,manifest.scope,manifest.id]) {
  assert.equal(new URL(path,scope).href,scope)
}
console.log('Passed offline assets and project URL checks')
