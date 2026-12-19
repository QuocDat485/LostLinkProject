import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

// Run the mock services directly without a browser or Cognito credentials.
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
const reports = await import(await loadService(path.join(services, 'reportService.ts')))
const matching = await import(await loadService(path.join(services, 'matchingService.ts')))
const notifications = await import(await loadService(path.join(services, 'demoNotificationService.ts')))
const claims = await import(await loadService(path.join(services, 'claimService.ts')))

function createReport(ownerId, type = 'FOUND', location = 'Test campus') {
  return reports.createReport({
    ownerId, type, location, category: 'Khác', title: 'Test item',
    description: 'Test description', occurredDate: '2026-12-12',
  })
}
function createClaim(reportId, claimantId) {
  return claims.createClaim({
    reportId, claimantId, itemFeatures: 'Black', uniqueFeatures: 'Initials',
    lastSeenLocation: 'Test campus', acceptedDeclaration: true,
  })
}
function events(userId, type) {
  return notifications.getNotifications(userId).filter(item => item.type === type)
}

test('matching excludes own, same-type, different-category and completed reports; ranks location', () => {
  const source = createReport('matching-owner', 'LOST')
  const far = createReport('matching-far', 'FOUND', 'Other campus')
  const near = createReport('matching-near')
  const own = createReport('matching-owner')
  const sameType = createReport('matching-same-type', 'LOST')
  const completed = createReport('matching-completed')
  reports.markReportCompleted(completed.id, 'matching-completed', new Date().toISOString())
  const differentCategory = reports.createReport({ ...near, ownerId: 'matching-category', category: 'Điện tử' })
  const matches = matching.getMyMatches('matching-owner')
    .filter(item => item.sourceReport.id === source.id)
  assert(matches.some(item => item.matchedReport.id === near.id))
  assert(matches.findIndex(item => item.matchedReport.id === near.id)
    < matches.findIndex(item => item.matchedReport.id === far.id))
  for (const excluded of [own, sameType, completed, differentCategory]) {
    assert(!matches.some(item => item.matchedReport.id === excluded.id))
  }
  assert.deepEqual(matching.getMyMatches(''), [])
  assert(matches.every(item => item.method === 'RULE_BASED' && !('similarityScore' in item)))
  reports.markReportCompleted(own.id, 'matching-owner', new Date().toISOString())
  assert(!matching.getMyMatches('matching-owner').some(item => item.sourceReport.id === own.id))
})

test('match notifications have stable IDs and read state scoped to the recipient', () => {
  createReport('read-owner', 'LOST')
  createReport('read-target')
  const first = notifications.getNotifications('read-owner')
  assert(first.length > 0)
  assert.deepEqual(notifications.getNotifications('read-owner'), first)
  assert.equal(new Set(first.map(item => item.id)).size, first.length)
  notifications.markNotificationRead(first[0].id, 'outsider')
  assert.equal(notifications.getNotifications('read-owner')[0].isRead, false)
  notifications.markNotificationRead(first[0].id, 'read-owner')
  assert.equal(notifications.getNotifications('read-owner')[0].isRead, true)
  notifications.markAllNotificationsRead('read-owner')
  assert.equal(notifications.getUnreadCount('read-owner'), 0)
  createReport('read-new-target')
  assert.equal(notifications.getUnreadCount('read-owner'), 1)
})

test('claim and handover events reach the correct recipients without duplicate confirmations', () => {
  const report = createReport('event-finder')
  const accepted = createClaim(report.id, 'event-claimant')
  createClaim(report.id, 'event-other')
  assert.equal(events('event-finder', 'CLAIM_RECEIVED').length, 2)
  assert.equal(events('event-claimant', 'CLAIM_RECEIVED').length, 0)
  claims.reviewClaim(accepted.id, 'event-finder', 'APPROVED')
  assert.equal(events('event-claimant', 'CLAIM_APPROVED').length, 1)
  assert.equal(events('event-other', 'CLAIM_REJECTED').length, 1)
  claims.confirmHandover(accepted.id, 'event-finder')
  assert.equal(events('event-claimant', 'HANDOVER_CONFIRMED').length, 1)
  assert.equal(events('event-finder', 'HANDOVER_CONFIRMED').length, 0)
  claims.confirmHandover(accepted.id, 'event-finder')
  assert.equal(events('event-claimant', 'HANDOVER_CONFIRMED').length, 1)
  claims.confirmHandover(accepted.id, 'event-claimant')
  for (const user of ['event-finder', 'event-claimant']) {
    const completed = events(user, 'HANDOVER_COMPLETED')
    assert.equal(completed.length, 1)
    assert.equal(completed[0].link, `/handover/${accepted.id}`)
  }
  claims.confirmHandover(accepted.id, 'event-claimant')
  assert.equal(events('event-finder', 'HANDOVER_COMPLETED').length, 1)
  assert(!matching.getMyMatches('event-claimant').some(item => item.matchedReport.id === report.id))
})

test('manual rejection notifies the claimant and subscriptions unsubscribe cleanly', () => {
  const report = createReport('reject-finder')
  const claim = createClaim(report.id, 'reject-claimant')
  let calls = 0
  const unsubscribe = notifications.subscribeNotifications(() => calls++)
  const revision = notifications.getNotificationRevision()
  claims.reviewClaim(claim.id, 'reject-finder', 'REJECTED', 'Evidence does not match')
  assert.equal(events('reject-claimant', 'CLAIM_REJECTED').length, 1)
  assert.equal(calls, 1)
  assert(notifications.getNotificationRevision() > revision)
  unsubscribe()
  notifications.markAllNotificationsRead('reject-claimant')
  assert.equal(calls, 1)
  assert.equal(notifications.getUnreadCount('reject-claimant'), 0)
})
