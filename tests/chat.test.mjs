import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const moduleCache = new Map()
async function loadService(file) {
  if (moduleCache.has(file)) return moduleCache.get(file)
  let code = stripTypeScriptTypes(readFileSync(file, 'utf8'))
    .replaceAll('import.meta.env.VITE_USE_MOCK', "'true'")
  for (const match of [...code.matchAll(/from\s+['"](\.[^'"]+)['"]/g)]) {
    const dependency = await loadService(path.resolve(path.dirname(file), `${match[1]}.ts`))
    code = code.replace(match[0], `from '${dependency}'`)
  }
  const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
  moduleCache.set(file, url)
  return url
}
const services = fileURLToPath(new URL('../src/services/', import.meta.url))
const load = async name => import(await loadService(path.join(services, `${name}.ts`)))
const reports = await load('reportService')
const claims = await load('claimService')
const chat = await load('messageService')

function setup(prefix, decision) {
  const finder = `${prefix}-finder`
  const claimant = `${prefix}-claimant`
  const report = reports.createReport({
    ownerId: finder, type: 'FOUND', category: 'Khác', location: 'Thư viện',
    title: prefix, description: 'Test item', occurredDate: '2026-01-01',
  })
  const claim = claims.createClaim({
    reportId: report.id, claimantId: claimant, itemFeatures: 'Black',
    uniqueFeatures: 'Initials', lastSeenLocation: 'Thư viện', acceptedDeclaration: true,
  })
  if (decision) claims.reviewClaim(claim.id, finder, decision, 'Insufficient evidence')
  return { finder, claimant, report, claim }
}
function send(conversationId, senderId, content = 'Hello') {
  return chat.sendMessage({ conversationId, senderId, content })
}

test('pending, rejected, missing and outsider conversations deny access and sending', () => {
  for (const decision of [undefined, 'REJECTED']) {
    const { finder, claimant, claim } = setup(`denied-${decision}`, decision)
    for (const user of [finder, claimant, 'outsider', '']) {
      assert.deepEqual(chat.getConversations(user), [])
      assert.equal(chat.getConversationById(claim.id, user), undefined)
      assert.deepEqual(chat.getMessages(claim.id, user), [])
      assert.throws(() => send(claim.id, user))
    }
  }
  assert.throws(() => send('missing', 'outsider'))
})

test('approved claims create exactly one conversation for each participant', () => {
  const { finder, claimant, claim, report } = setup('approved-chat', 'APPROVED')
  for (const user of [finder, claimant]) {
    const conversations = chat.getConversations(user)
    assert.equal(conversations.length, 1)
    assert.equal(conversations[0].id, claim.id)
    assert.equal(conversations[0].reportId, report.id)
    assert.deepEqual(chat.getConversations(user), conversations)
  }
  send(claim.id, finder, '  Meet at the library  ')
  send(claim.id, claimant, 'Thank you!')
  const history = chat.getMessages(claim.id, claimant)
  assert.equal(history.length, 2)
  assert.equal(history[0].content, 'Meet at the library')
  assert.equal(history[1].senderId, claimant)
  assert.deepEqual(chat.getMessages(claim.id, finder), history)
  assert.equal(chat.getConversationById(claim.id, 'outsider'), undefined)
  assert.deepEqual(chat.getMessages(claim.id, 'outsider'), [])
  assert.throws(() => send(claim.id, 'outsider'))
})

test('message validation and subscriptions emit only for accepted messages', async () => {
  const { finder, claim } = setup('validation-chat', 'APPROVED')
  let changes = 0
  const unsubscribe = chat.subscribeMessages(() => changes++)
  const revision = chat.getMessageRevision()
  for (const content of ['', ' \n\t ', 'x'.repeat(1001)]) {
    assert.throws(() => send(claim.id, finder, content))
  }
  assert.equal(chat.getMessageRevision(), revision)
  send(claim.id, finder, 'x'.repeat(1000))
  assert.equal(changes, 1)
  assert.equal(chat.getMessageRevision(), revision + 1)
  unsubscribe()
  // A later message moves this conversation ahead of another approved claim.
  setup('validation-chat', 'APPROVED')
  await new Promise(resolve => setTimeout(resolve, 5))
  send(claim.id, finder, '<script>plain text</script>\nSecond line')
  assert.equal(changes, 1)
  assert.equal(chat.getConversations(finder)[0].id, claim.id)
  assert.equal(chat.getConversations(finder)[0].lastMessage.content,
    '<script>plain text</script>\nSecond line')
})

test('handover allows messages at 50%, then locks sending and preserves history at 100%', () => {
  const { finder, claimant, claim } = setup('completed-chat', 'APPROVED')
  send(claim.id, finder, 'Please collect your item')
  claims.confirmHandover(claim.id, finder)
  send(claim.id, claimant, 'Received, thank you')
  assert.equal(chat.getConversationById(claim.id, claimant).isCompleted, false)
  const history = chat.getMessages(claim.id, finder)
  claims.confirmHandover(claim.id, claimant)
  for (const user of [finder, claimant]) {
    assert.equal(chat.getConversationById(claim.id, user).isCompleted, true)
    assert.throws(() => send(claim.id, user))
    assert.deepEqual(chat.getMessages(claim.id, user), history)
    assert.equal(chat.getConversations(user).length, 1)
  }
})
