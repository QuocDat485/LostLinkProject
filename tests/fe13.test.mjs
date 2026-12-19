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
const src = fileURLToPath(new URL('../src/', import.meta.url))
const load = async name => import(await loadService(path.join(src, `${name}.ts`)))
const reports = await load('services/reportService')
const claims = await load('services/claimService')
const management = await load('services/reportManagementService')
const matching = await load('services/matchingService')
const notifications = await load('services/demoNotificationService')
const { matchesSearch } = await load('utils/search')

const input = {
  title: 'Ví da đen', category: 'Ví & phụ kiện', location: 'Thư viện',
  description: 'Ví có tên ở mặt trong', occurredDate: '2026-01-01',
}
function create(ownerId, type = 'FOUND') {
  return reports.createReport({ ...input, ownerId, type, imageUrl: 'original-image' })
}
function claim(reportId, claimantId) {
  return claims.createClaim({
    reportId, claimantId, itemFeatures: 'Black', uniqueFeatures: 'Initials',
    lastSeenLocation: 'Thư viện', acceptedDeclaration: true,
  })
}

test('only the owner can manage open reports and immutable fields survive updates', () => {
  const report = create('manage-owner')
  assert.deepEqual(reports.getMyReports(''), [])
  assert(reports.getMyReports('manage-owner').every(item => item.ownerId === 'manage-owner'))
  assert.equal(management.getReportManagementPermission(report.id, 'outsider').allowed, false)
  assert.throws(() => management.updateMyReport(report.id, 'outsider', input))
  assert.throws(() => management.deleteMyReport(report.id, 'outsider'))
  assert.throws(() => management.deleteMyReport('missing', 'manage-owner'))
  const updated = management.updateMyReport(report.id, 'manage-owner', {
    ...input, title: '  Tên mới  ', ownerId: 'outsider', type: 'LOST',
    status: 'COMPLETED', id: 'changed', imageUrl: 'changed-image',
  })
  assert.equal(updated.title, 'Tên mới')
  for (const field of ['id', 'ownerId', 'type', 'status', 'imageUrl', 'createdAt']) {
    assert.equal(updated[field], report[field])
  }
  management.deleteMyReport(report.id, 'manage-owner')
  assert.equal(reports.getReportById(report.id), undefined)
})

test('all claim history blocks editing/deletion, including rejected and completed claims', () => {
  const report = create('locked-owner')
  const request = claim(report.id, 'locked-claimant')
  function assertLocked() {
    assert.equal(management.getReportManagementPermission(report.id, 'locked-owner').allowed, false)
    assert.throws(() => management.updateMyReport(report.id, 'locked-owner', input))
    assert.throws(() => management.deleteMyReport(report.id, 'locked-owner'))
  }
  assertLocked()
  claims.reviewClaim(request.id, 'locked-owner', 'REJECTED', 'Insufficient evidence')
  assertLocked()
  const approved = claim(report.id, 'locked-approved')
  claims.reviewClaim(approved.id, 'locked-owner', 'APPROVED')
  assertLocked()
  claims.confirmHandover(approved.id, 'locked-owner')
  assertLocked()
  claims.confirmHandover(approved.id, 'locked-approved')
  assertLocked()
  assert.equal(reports.getReportById(report.id).status, 'COMPLETED')
})

test('invalid input is rejected without changing reports, including impossible and future dates', () => {
  const report = create('validation-owner')
  const invalid = [
    { title: ' ' }, { description: '' }, { title: 'x'.repeat(101) },
    { description: 'x'.repeat(1001) }, { category: 'Invalid' },
    { location: 'Invalid' }, { occurredDate: '' }, { occurredDate: '2026-02-30' },
    { occurredDate: '2025-02-29' }, { occurredDate: '2026-13-01' },
    { occurredDate: '2999-01-01' }, { occurredDate: '01/01/2026' },
  ]
  for (const patch of invalid) {
    assert.throws(() => management.updateMyReport(report.id, 'validation-owner', { ...input, ...patch }))
    assert.deepEqual(reports.getReportById(report.id), report)
  }
  assert(matchesSearch('vi da den thu vien', [report.title, report.location]))
})

test('editing and deleting recalculate matching and notify subscribers', () => {
  const lost = create('match-edit-source', 'LOST')
  const found = create('match-edit-target')
  const pairId = `${lost.id}:${found.id}`
  const hasPair = () => matching.getMyMatches('match-edit-source').some(item => item.id === pairId)
  assert(hasPair())
  let changes = 0
  const unsubscribe = notifications.subscribeNotifications(() => changes++)
  management.updateMyReport(found.id, 'match-edit-target', { ...input, category: 'Điện tử' })
  assert(!hasPair())
  assert(!notifications.getNotifications('match-edit-source').some(item => item.id === `match:${pairId}`))
  management.updateMyReport(found.id, 'match-edit-target', input)
  assert(hasPair())
  management.deleteMyReport(found.id, 'match-edit-target')
  assert(!hasPair())
  assert.equal(changes, 3)
  unsubscribe()
})
