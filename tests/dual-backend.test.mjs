import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import axios from 'axios'

function createLoader(useMock = true) {
  const cache = new Map()
  const environment = {
    VITE_USE_MOCK: String(useMock), VITE_API_BASE_URL: '',
    VITE_API_TIMEOUT: '15000', VITE_WS_URL: 'wss://socket.example.test/chat',
  }
  async function load(file) {
    if (cache.has(file)) return cache.get(file)
    let code = stripTypeScriptTypes(readFileSync(file, 'utf8'))
      .replaceAll('import.meta.env', `(${JSON.stringify(environment)})`)
    for (const match of [...code.matchAll(/from\s+['"]([^'"]+)['"]/g)]) {
      const dependency = match[1].startsWith('.')
        ? await load(path.resolve(path.dirname(file), `${match[1]}.ts`))
        : import.meta.resolve(match[1])
      code = code.replace(match[0], `from '${dependency}'`)
    }
    const url = `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
    cache.set(file, url)
    return url
  }
  const root = fileURLToPath(new URL('../src/', import.meta.url))
  return async name => import(await load(path.join(root, `${name}.ts`)))
}

const load = createLoader(false)
const { createApiClient } = await load('services/api/apiClient')
const { createMemberService, parsePage, mergeMemberReports, validateVerificationAnswers } = await load('services/memberService')
const { resolveBusinessHandover, handoverView } = await load('services/businessHandover')
const { createMemberUploader, validateMemberImage } = await load('services/memberUpload')
const { createAIReportService } = await load('services/aiReportService')
const { createAISearchService } = await load('services/aiSearchService')
const { loadMatches, businessReportId } = await load('services/aiMatches')
const { startRealtimeConnection } = await load('services/api/realtimeConnection')
const notifications = await load('services/notificationService')
function client(baseURL, handler) {
  const api = createApiClient(baseURL, async () => 'access-token')
  const requests = []
  api.defaults.adapter = async config => {
    const body = config.data ? JSON.parse(config.data) : undefined
    requests.push({ method: config.method, url: config.url, params: config.params, body, token: config.headers.get('Authorization'), signal: config.signal })
    return { data: await handler(requests.at(-1)), status: 200, statusText: 'OK', headers: {}, config }
  }
  return { api, requests }
}
const input = { type: 'LOST', title: 'Black backpack', description: 'A black backpack with two zips', category: 'BAG', location: 'Library', occurredAt: '2026-01-01T00:00:00.000Z' }

test('Member 2 create, presign, raw PUT, confirm and detail stay on one report; failed confirm retries without duplicate writes', async () => {
  let confirms = 0, puts = 0
  const ticket = { uploadUrl: 'https://bucket.example.test/upload', imageId: 'photo.jpg', objectKey: 'reports/user/member-id/photo.jpg', expiresIn: 300, requiredHeaders: { 'Content-Type': 'image/jpeg', 'If-None-Match': '*' } }
  const fake = client('https://member.example.test', request => {
    if (request.url.endsWith('/uploads')) return ticket
    if (request.url.endsWith('/images/confirm')) {
      if (++confirms === 1) throw new Error('confirm offline')
      return { reportId: 'member-id', imageId: 'photo.jpg', objectKey: ticket.objectKey }
    }
    return { ...input, reportId: 'member-id', ownerId: 'user', version: 1, status: 'OPEN', imageIds: [], createdAt: input.occurredAt }
  })
  const service = createMemberService(fake.api)
  const report = await service.create({ ...input, ownerId: 'must-not-send', image_base64: 'must-not-send' })
  assert.equal(report.reportId, 'member-id')
  assert.deepEqual(fake.requests[0].body, input)
  const file = new File(['jpeg-data'], 'image.jpg', { type: 'image/jpeg' })
  const oldFetch = globalThis.fetch
  globalThis.fetch = async (url, options) => {
    puts++
    assert.equal(url, ticket.uploadUrl)
    assert.equal(options.method, 'PUT')
    assert.equal(options.body, file)
    assert.equal(options.headers.get('Authorization'), null)
    assert.equal(options.headers.get('If-None-Match'), '*')
    assert.equal(options.credentials, 'omit')
    return { ok: true }
  }
  try {
    const upload = createMemberUploader(service)
    const progress = { uploaded: false, confirmed: false }
    await assert.rejects(upload(report.reportId, file, progress), /confirm offline/)
    assert.equal(progress.uploaded, true)
    await upload(report.reportId, file, progress)
    await upload(report.reportId, file, progress)
    assert.equal(puts, 1)
    assert.equal(confirms, 2)
    assert.equal(fake.requests.filter(r => r.url === '/reports').length, 1)
    assert.deepEqual(fake.requests.find(r => r.url.endsWith('/uploads')).body, { contentType: 'image/jpeg', size: file.size })
    assert.deepEqual(fake.requests.find(r => r.url.endsWith('/images/confirm')).body, { imageId: 'photo.jpg' })
    assert.equal((await service.detail('member-id')).version, 1)
    assert(fake.requests.every(r => r.token === 'Bearer access-token'))
  } finally { globalThis.fetch = oldFetch }
})

test('failed PUT retries upload for the same report and confirms only after successful PUT', async () => {
  let puts = 0, confirms = 0
  const ids = []
  const upload = createMemberUploader({
    uploadTicket: async id => { ids.push(id); return { uploadUrl: 'https://s3.example.test/x', objectKey: 'x', imageId: 'x', requiredHeaders: {} } },
    confirm: async id => { ids.push(id); confirms++ },
  }, async () => { if (++puts === 1) throw new Error('PUT failed'); return 'x' })
  const state = { uploaded: false, confirmed: false }
  await assert.rejects(upload('same-id', new File(['x'], 'x'), state), /PUT failed/)
  assert.equal(confirms, 0)
  await upload('same-id', new File(['x'], 'x'), state)
  assert.equal(confirms, 1)
  assert(ids.every(id => id === 'same-id'))
})

test('pagination preserves opaque and separate LOST/FOUND cursors, including empty pages', async () => {
  const fake = client('https://member.example.test', () => ({ items: [], nextToken: 'opaque+/=' }))
  const service = createMemberService(fake.api)
  const lost = await service.list('LOST'), found = await service.list('FOUND')
  assert.equal(lost.nextToken, 'opaque+/=')
  await service.list('LOST', lost.nextToken)
  await service.list('FOUND', found.nextToken)
  assert.deepEqual(fake.requests.map(r => r.params), [
    { type: 'LOST', status: 'OPEN', limit: 20, nextToken: undefined },
    { type: 'FOUND', status: 'OPEN', limit: 20, nextToken: undefined },
    { type: 'LOST', status: 'OPEN', limit: 20, nextToken: 'opaque+/=' },
    { type: 'FOUND', status: 'OPEN', limit: 20, nextToken: 'opaque+/=' },
  ])
  assert.throws(() => parsePage({ items: [] }), /Member 2/)
})

test('optimistic editing sends expectedVersion and mutable fields only; conflict does not retry', async () => {
  const fake = client('https://member.example.test', request => {
    assert.equal(request.method, 'patch')
    throw new axios.AxiosError('conflict', undefined, undefined, undefined, { status: 409 })
  })
  await assert.rejects(createMemberService(fake.api).update('member-id', 3, { ...input, ownerId: 'bad', status: 'CLOSED' }), error => error.status === 409)
  assert.deepEqual(fake.requests[0].body, { expectedVersion: 3, title: input.title, description: input.description, category: input.category, location: input.location, occurredAt: input.occurredAt })
  assert.equal(fake.requests.length, 1)
})

test('Member personal endpoints send no user ID and encode opaque notification IDs', async () => {
  const fake = client('https://member.example.test', request => request.url.endsWith('/url') ? { downloadUrl: 'https://s3.example.test/signed' } : request.method === 'patch' ? { notificationId: 'opaque+/=', eventId: 'event-1', eventType: 'CLAIM_SUBMITTED', entityId: 'claim-1', message: 'New claim', createdAt: input.occurredAt, kind: 'CLAIM', readAt: input.occurredAt } : { items: [], nextToken: 'continue' })
  const service = createMemberService(fake.api)
  assert.equal((await service.mine()).nextToken, 'continue')
  for (const kind of ['notifications', 'history', 'claims']) await service.events(kind, 'continue')
  await service.read('opaque+/=')
  assert.equal(fake.requests.at(-1).url, '/me/notifications/opaque%2B%2F%3D')
  assert.deepEqual(fake.requests.at(-1).body, {})
  assert(fake.requests.every(r => !r.params?.userId))
  assert.equal(await service.imageUrl('member-id', 'photo.jpg'), 'https://s3.example.test/signed')
})

const proof = { hiddenDetail: 'A hidden scratch', lostLocation: 'Library', lostTime: '19 Dec at 2pm' }
const claimSummary = { claimId: 'claim-1', reportId: 'found-id', status: 'PENDING', version: 1, createdAt: input.occurredAt }

test('claim creation sends only the three verified fields and validates limits before making a request', async () => {
  const fake = client('https://member.example.test', () => ({ ...claimSummary, claimantId: 'user-A' }))
  const service = createMemberService(fake.api)
  const claim = await service.createClaim('found-id', { ...proof, hiddenDetail: ' A hidden scratch ', proofKeys: ['not-allowed'], imageKeys: ['not-allowed'] })
  assert.equal(claim.claimId, 'claim-1')
  assert.equal(fake.requests[0].url, '/reports/found-id/claims')
  assert.deepEqual(fake.requests[0].body, { verificationAnswers: proof })
  for (const answers of [{ ...proof, hiddenDetail: '1234' }, { ...proof, hiddenDetail: 'x'.repeat(501) }, { ...proof, lostLocation: 'x' }, { ...proof, lostTime: 'x'.repeat(101) }]) {
    await assert.rejects(service.createClaim('found-id', answers))
  }
  assert.equal(fake.requests.length, 1)
  assert.equal(validateVerificationAnswers({ hiddenDetail: 'x'.repeat(500), lostLocation: 'x'.repeat(200), lostTime: 'x'.repeat(100) }).hiddenDetail.length, 500)
})

test('sent and received claim pagination stay independent, claim detail works with and without future handover fields', async () => {
  let extended = false
  const fake = client('https://member.example.test', request => {
    if (request.url === '/claims/claim-1') return { ...claimSummary, claimantId: 'user-A', verificationAnswers: proof, ...(extended ? { status: 'ACCEPTED', version: 2, matchId: 'business-match', handover: { status: 'AWAITING_HANDOVER', ownerConfirmed: false, claimantConfirmed: false, version: 1 } } : {}) }
    if (request.url === '/me/claims') return { items: [], nextToken: 'sent+/=' }
    return { items: [{ ...claimSummary, claimantId: 'user-A' }], nextToken: 'received+/=' }
  })
  const service = createMemberService(fake.api)
  assert.equal((await service.sentClaims()).nextToken, 'sent+/=')
  assert.equal((await service.reportClaims('found-id')).nextToken, 'received+/=')
  await service.sentClaims('sent+/=')
  await service.reportClaims('found-id', 'received+/=')
  assert.deepEqual(fake.requests.slice(0, 4).map(r => [r.url, r.params]), [['/me/claims', { limit: 20, nextToken: undefined }], ['/reports/found-id/claims', { limit: 20, nextToken: undefined }], ['/me/claims', { limit: 20, nextToken: 'sent+/=' }], ['/reports/found-id/claims', { limit: 20, nextToken: 'received+/=' }]])
  const initial = await service.claimDetail('claim-1')
  assert.equal(initial.matchId, undefined)
  assert.deepEqual(initial.verificationAnswers, proof)
  extended = true
  const accepted = await service.claimDetail('claim-1')
  assert.equal(accepted.matchId, 'business-match')
  assert.equal(accepted.handover.ownerConfirmed, false)
  assert(fake.requests.every(r => r.method === 'get'))
})

test('claim decisions use the current version, accept requires Business Match ID and conflicts are not retried', async () => {
  const fake = client('https://member.example.test', request => {
    const action = request.url.split('/').at(-1)
    if (request.body.expectedVersion === 8) throw new axios.AxiosError('conflict', undefined, undefined, undefined, { status: 409 })
    return { claimId: 'claim-1', reportId: 'found-id', status: { accept: 'ACCEPTED', reject: 'REJECTED', cancel: 'CANCELLED' }[action], version: request.body.expectedVersion + 1, ...(action === 'accept' ? { matchId: 'business-match' } : {}) }
  })
  const service = createMemberService(fake.api)
  assert.equal((await service.actOnClaim('claim-1', 'accept', 5)).matchId, 'business-match')
  assert.equal((await service.actOnClaim('claim-1', 'reject', 2)).status, 'REJECTED')
  assert.equal((await service.actOnClaim('claim-1', 'cancel', 3)).status, 'CANCELLED')
  await assert.rejects(service.actOnClaim('claim-1', 'cancel', 8), error => error.status === 409)
  await assert.rejects(service.actOnClaim('claim-1', 'accept', 0))
  assert.deepEqual(fake.requests.map(r => [r.url, r.body]), [['/claims/claim-1/accept', { expectedVersion: 5 }], ['/claims/claim-1/reject', { expectedVersion: 2 }], ['/claims/claim-1/cancel', { expectedVersion: 3 }], ['/claims/claim-1/cancel', { expectedVersion: 8 }]])
  const missingMatch = client('https://member.example.test', () => ({ claimId: 'claim-1', reportId: 'found-id', status: 'ACCEPTED', version: 2 }))
  await assert.rejects(createMemberService(missingMatch.api).actOnClaim('claim-1', 'accept', 1))
})

test('handover confirmation sends an empty body to Business Match and validates completion and IDs', async () => {
  let completed = false
  const fake = client('https://member.example.test', () => ({ matchId: 'business-match', claimId: 'claim-1', reportId: 'found-id', status: completed ? 'COMPLETED' : 'AWAITING_HANDOVER', ownerConfirmed: true, claimantConfirmed: completed, version: completed ? 3 : 2 }))
  const service = createMemberService(fake.api)
  const partial = await service.confirmHandover('business-match', 'claim-1', 'found-id')
  assert.equal(partial.status, 'AWAITING_HANDOVER')
  assert.equal(partial.claimantConfirmed, false)
  completed = true
  assert.equal((await service.confirmHandover('business-match', 'claim-1', 'found-id')).status, 'COMPLETED')
  assert(fake.requests.every(r => r.method === 'post' && r.url === '/matches/business-match/confirm'))
  assert.deepEqual(fake.requests.map(r => r.body), [{}, {}])
  await assert.rejects(service.confirmHandover('mem2-ai-id', 'claim-1', 'found-id'))
  await assert.rejects(service.detail('mem2-ai-report'))
  assert.equal(fake.requests.length, 2)
  await assert.rejects(service.confirmHandover('different-match', 'claim-1', 'found-id'))
  const invalidComplete = client('https://member.example.test', () => ({ matchId: 'business-match', claimId: 'claim-1', reportId: 'found-id', status: 'COMPLETED', ownerConfirmed: true, claimantConfirmed: false, version: 3 }))
  await assert.rejects(createMemberService(invalidComplete.api).confirmHandover('business-match', 'claim-1', 'found-id'))
})

test('expanded claim detail restores both participants on reload, updates 0/50/100%, and protects the Business Match ID', async () => {
  let ownerConfirmed = false, claimantConfirmed = false, version = 1
  const reportId = 'found-id', claimId = 'claim-1', matchId = 'business-match'
  const currentState = () => ({ status: ownerConfirmed && claimantConfirmed ? 'COMPLETED' : 'AWAITING_HANDOVER', ownerConfirmed, claimantConfirmed, version })
  const currentClaim = () => ({ ...claimSummary, claimantId: 'claimant', status: currentState().status === 'COMPLETED' ? 'COMPLETED' : 'ACCEPTED', matchId, verificationAnswers: proof, handover: currentState() })
  function session(userId) {
    const fake = client('https://member.example.test', request => {
      if (!['owner', 'claimant'].includes(userId)) throw new axios.AxiosError('Forbidden', undefined, undefined, undefined, { status: 403 })
      if (request.method === 'post') {
        assert.equal(request.url, '/matches/' + matchId + '/confirm')
        assert.deepEqual(request.body, {})
        if (userId === 'owner') ownerConfirmed = true
        else claimantConfirmed = true
        version++
        return { ...currentState(), matchId, claimId, reportId }
      }
      if (request.url === '/claims/' + claimId) return currentClaim()
      if (request.url === '/reports/' + reportId) return { ...input, reportId, type: 'FOUND', ownerId: 'owner', version, createdAt: input.occurredAt, status: currentState().status === 'COMPLETED' ? 'RESOLVED' : 'RESERVED' }
      throw new Error('Unexpected route')
    })
    return { ...fake, service: createMemberService(fake.api) }
  }

  const owner = session('owner')
  let claim = await owner.service.claimDetail(claimId)
  let report = await owner.service.detail(reportId)
  let known = resolveBusinessHandover(claim) // Fresh session; no accept response cache.
  assert.equal(known.matchId, matchId)
  assert.deepEqual(handoverView(claim, report, 'owner', known), { isOwner: true, isClaimant: false, completed: false, progress: 0, canConfirm: true })
  assert.equal(handoverView(claim, report, 'outsider', known).canConfirm, false)
  const first = await owner.service.confirmHandover(known.matchId, claimId, reportId)
  claim = await owner.service.claimDetail(claimId)
  report = await owner.service.detail(reportId)
  known = resolveBusinessHandover(claim)
  assert.equal(first.ownerConfirmed, true)
  assert.equal(handoverView(claim, report, 'owner', known).progress, 50)
  assert.equal(handoverView(claim, report, 'owner', known).canConfirm, false)
  assert.equal(report.status, 'RESERVED')

  const claimant = session('claimant') // Another login, no local Business Match cache.
  claim = await claimant.service.claimDetail(claimId)
  report = await claimant.service.detail(reportId)
  known = resolveBusinessHandover(claim)
  assert.equal(handoverView(claim, report, 'claimant', known).progress, 50)
  assert.equal(handoverView(claim, report, 'claimant', known).canConfirm, true)
  await claimant.service.confirmHandover(known.matchId, claimId, reportId)
  claim = await claimant.service.claimDetail(claimId)
  report = await claimant.service.detail(reportId)
  assert.equal(handoverView(claim, report, 'claimant', resolveBusinessHandover(claim)).completed, true)
  assert.equal(handoverView(claim, report, 'claimant', resolveBusinessHandover(claim)).progress, 100)
  assert.equal(report.status, 'RESOLVED')
  const reloaded = session('owner')
  const reloadedClaim = await reloaded.service.claimDetail(claimId)
  const reloadedView = handoverView(reloadedClaim, await reloaded.service.detail(reportId), 'owner', resolveBusinessHandover(reloadedClaim))
  assert.equal(reloadedView.canConfirm, false)
  assert.equal(reloadedView.progress, 100)
  assert.equal(reloadedView.completed, true)
  assert.equal(reloaded.requests.filter(r => r.method === 'post').length, 0)
  const outsider = session('outsider')
  await assert.rejects(outsider.service.claimDetail(claimId), error => error.status === 403)
  await assert.rejects(outsider.service.confirmHandover(matchId, claimId, reportId), error => error.status === 403)
})

test('handover with absent/null fields is never invented and only backend COMPLETED marks completion', async () => {
  const accepted = { ...claimSummary, claimantId: 'claimant', status: 'ACCEPTED', verificationAnswers: proof }
  const report = { ...input, reportId: 'found-id', ownerId: 'owner' }
  assert.equal(resolveBusinessHandover(accepted), undefined)
  const cache = { matchId: 'business-match', reportId: 'found-id', state: { status: 'AWAITING_HANDOVER', ownerConfirmed: true, claimantConfirmed: false, version: 2 } }
  assert.equal(resolveBusinessHandover(accepted, cache).state.version, 2)
  assert.equal(resolveBusinessHandover({ ...accepted, matchId: null, handover: null }, cache), undefined)
  const awaiting = { ...accepted, matchId: 'business-match', handover: { status: 'AWAITING_HANDOVER', ownerConfirmed: true, claimantConfirmed: true, version: 3 } }
  assert.equal(handoverView(awaiting, report, 'owner', resolveBusinessHandover(awaiting)).progress, 100)
  assert.equal(handoverView(awaiting, report, 'owner', resolveBusinessHandover(awaiting)).completed, false)
  const old = { ...accepted, matchId: 'business-match', handover: { status: 'AWAITING_HANDOVER', ownerConfirmed: false, claimantConfirmed: false, version: 1 } }
  assert.equal(resolveBusinessHandover(old, cache).state.ownerConfirmed, true)
  const none = client('https://member.example.test', () => ({ ...claimSummary, claimantId: 'claimant', verificationAnswers: proof, matchId: null, handover: null }))
  assert.equal((await createMemberService(none.api).claimDetail('claim-1')).matchId, null)
})

test('close report and persistent Business activity use verified routes and notification IDs', async () => {
  const row = { eventId: 'event-1', eventType: 'REPORT_CLOSED', entityId: 'found-id', message: 'Closed', createdAt: input.occurredAt, kind: 'REPORT' }
  const note = { ...row, notificationId: 'business-note', readAt: null }
  const fake = client('https://member.example.test', request => request.method === 'post' ? { reportId: 'found-id', status: 'CLOSED' } : request.method === 'patch' ? { ...note, readAt: input.occurredAt } : request.url === '/me/history' ? { items: [row], nextToken: null } : { items: [note], nextToken: 'cursor' })
  const service = createMemberService(fake.api)
  for (const reason of ['NO_LONGER_NEEDED', 'FOUND_ELSEWHERE', 'DUPLICATE']) await service.close('found-id', 7, reason)
  assert.deepEqual(fake.requests.map(r => [r.url, r.body]), ['NO_LONGER_NEEDED', 'FOUND_ELSEWHERE', 'DUPLICATE'].map(reason => ['/reports/found-id/close', { expectedVersion: 7, reason }]))
  await assert.rejects(service.close('found-id', 7, 'WRONG'))
  await assert.rejects(service.close('found-id', 0, 'DUPLICATE'))
  assert.equal((await service.events('notifications')).items[0].readAt, null)
  assert.equal((await service.events('history')).items[0].eventId, 'event-1')
  assert.equal((await service.read('business-note')).readAt, input.occurredAt)
  assert.equal(fake.requests.at(-1).url, '/me/notifications/business-note')
  assert.deepEqual(fake.requests.at(-1).body, {})
  assert(fake.requests.every(r => !r.url.startsWith('/ui/')))
})

test('Member API failure never falls back to mock reports', async () => {
  const fake = client('https://member.example.test', () => { throw new Error('Member unavailable') })
  await assert.rejects(createMemberService(fake.api).list('FOUND'), /Member unavailable/)
  await assert.rejects(createMemberService(fake.api).mine(), /Member unavailable/)
})

test('Member image checks enforce static 12 MP and 5 MiB limits', async () => {
  const bitmap = globalThis.createImageBitmap
  let closed = 0
  globalThis.createImageBitmap = async () => ({ width: 4000, height: 3001, close: () => closed++ })
  try {
    await assert.rejects(validateMemberImage(new File(['image'], 'image.jpg', { type: 'image/jpeg' })), /12 megapixel/)
    assert.equal(closed, 1)
    await assert.rejects(validateMemberImage(new File(['acTL'], 'image.png', { type: 'image/png' })))
    await assert.rejects(validateMemberImage(new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.jpg', { type: 'image/jpeg' })))
  } finally { globalThis.createImageBitmap = bitmap }
})

test('AI creation, all processing states and matching retain the independent UI API contract', async () => {
  let status = 'PENDING'
  const fake = client('https://ai.example.test', request => request.url === '/ui/matches' ? { matches: [{ match_id: 'ai-match' }] } : request.url === '/ui/reports' && request.method === 'get' ? { reports: [{ report_id: 'ai-id' }] } : { report: { report_id: 'ai-id', processing_status: status } })
  const ai = createAIReportService(fake.api)
  const payload = { request_id: 'stable-id', report_type: 'LOST', title: 'AI only', description: 'Test image', location: 'Lab', occurred_at: input.occurredAt, image_base64: 'encoded-image' }
  assert.equal((await ai.create(payload)).data.report.report_id, 'ai-id')
  for (status of ['PENDING', 'PROCESSING', 'READY', 'FAILED']) assert.equal((await ai.detail('ai-id')).data.report.processing_status, status)
  assert.equal((await ai.list()).data.reports[0].report_id, 'ai-id')
  assert.equal((await ai.matches('LAB')).data.matches[0].match_id, 'ai-match')
  assert.equal(fake.requests.at(-1).params.source_system, 'LAB')
  assert.deepEqual(fake.requests[0].body, payload)
  assert(fake.requests.every(r => r.url.startsWith('/ui/')))
})

test('AI text, image and combined search keep their payloads and reject malformed results', async () => {
  const fake = client('https://ai.example.test', () => ({ results: [{ report_id: 'ai-only' }] }))
  const ai = createAISearchService(fake.api)
  const previous = globalThis.FileReader
  globalThis.FileReader = class { readAsDataURL() { this.result = 'data:image/jpeg;base64,aW1hZ2U='; this.onload() } }
  try {
    const file = new File(['image'], 'image.jpg', { type: 'image/jpeg' })
    assert.equal((await ai.searchAIText(' wallet ', 'FOUND', 'LAB'))[0].report_id, 'ai-only')
    await ai.searchAIImage(file, 'LOST', undefined, 'LAB')
    await ai.searchAIImage(file, 'FOUND', ' black wallet ', 'LAB')
    assert.deepEqual(fake.requests.map(({ method, url }) => [method, url]), [
      ['post', '/ui/search/text'],
      ['post', '/ui/search/image'],
      ['post', '/ui/search/image'],
    ])
    assert.deepEqual(fake.requests[0].body, { query: 'wallet', report_type: 'FOUND', source_system: 'LAB' })
    assert.deepEqual(fake.requests[1].body, { mode: 'image', image_base64: 'aW1hZ2U=', report_type: 'LOST', query: '', source_system: 'LAB' })
    assert.equal(fake.requests[2].body.mode, 'combined')
    assert.equal(fake.requests[2].body.query, 'black wallet')
    await assert.rejects(ai.searchAIImage(new File(['x'], 'bad.gif', { type: 'image/gif' }), 'LOST'))
    const invalid = createAISearchService(client('https://ai.example.test', () => ({ results: [{}] })).api)
    await assert.rejects(invalid.searchAIText('x', 'LOST'), /report_id/)
  } finally { globalThis.FileReader = previous }
})

test('MEM2 matches use source IDs, verify ownership, and reject AI IDs; LAB is separate', async () => {
  const lost = { report_id: 'mem2-lost', source_report_id: 'lost-id', source_system: 'MEM2' }
  const found = { report_id: 'mem2-found', source_report_id: 'found-id', source_system: 'MEM2' }
  const match = { match_id: 'match', status: 'CANDIDATE', final_score: 0.96, matching_score: 1, lost_report: lost, found_report: found }
  const foreign = { ...match, match_id: 'other', lost_report: { ...lost, source_report_id: 'other-lost' }, found_report: { ...found, source_report_id: 'other-found' } }
  const lab = { ...match, match_id: 'lab', source_system: 'LAB' }
  const api = client('https://ai.example.test', () => ({ matches: [match, foreign, lab] }))
  const ids = []
  const detail = async id => {
    ids.push(id)
    return { reportId: id, type: id.includes('lost') ? 'LOST' : 'FOUND', ownerId: id === 'lost-id' ? 'user-A' : id === 'found-id' ? 'user-B' : 'someone-else', status: 'OPEN' }
  }
  const matches = await loadMatches(createAIReportService(api.api).matches, detail, 'MEM2', 'user-A')
  assert.deepEqual(matches.map(row => row.match_id), ['match'])
  assert.equal(matches[0].found_report.member.reportId, 'found-id')
  assert.equal(api.requests[0].params.source_system, 'MEM2')
  assert(ids.every(id => !id.startsWith('mem2-')))
  assert.throws(() => businessReportId({ source_report_id: 'mem2-false' }))
  assert.throws(() => businessReportId({ report_id: 'mem2-lost' }))
  const forB = await loadMatches(createAIReportService(api.api).matches, detail, 'MEM2', 'user-B')
  assert.equal(forB[0].match_id, 'match')
  assert.deepEqual(await loadMatches(createAIReportService(api.api).matches, detail, 'LAB', 'user-A'), [])
})

test('MEM2 search uses source filter and Business IDs, never returns LAB or closed reports', async () => {
  const fake = client('https://ai.example.test', () => ({ results: [
    { report_id: 'mem2-1', source_report_id: 'business-1', source_system: 'MEM2' },
    { report_id: 'mem2-2', source_report_id: 'business-2', source_system: 'MEM2' },
    { report_id: 'mem2-3', source_report_id: 'business-3', source_system: 'MEM2' },
    { report_id: 'lab-1', source_system: 'LAB' },
  ] }))
  const ids = []
  const ai = createAISearchService(fake.api, async id => {
    ids.push(id)
    return { reportId: id, ownerId: 'different-account', type: id === 'business-3' ? 'LOST' : 'FOUND', status: id === 'business-2' ? 'CLOSED' : 'OPEN' }
  })
  const results = await ai.searchAIText('wallet', 'FOUND')
  assert.deepEqual(ids, ['business-1', 'business-2', 'business-3'])
  assert.deepEqual(fake.requests[0].body, { query: 'wallet', report_type: 'FOUND', source_system: 'MEM2' })
  assert.deepEqual(results.map(row => row.member.reportId), ['business-1'])
  assert.deepEqual((await ai.searchAIText('wallet', 'LOST')).map(row => row.member.reportId), ['business-3'])
  const original = globalThis.FileReader
  globalThis.FileReader = class { readAsDataURL() { this.result = 'data:image/jpeg;base64,eA=='; this.onload() } }
  try {
    await ai.searchAIImage(new File(['x'], 'x.jpg', { type: 'image/jpeg' }), 'FOUND')
    assert.deepEqual(fake.requests.at(-1).body, { mode: 'image', image_base64: 'eA==', report_type: 'FOUND', query: '', source_system: 'MEM2' })
  } finally { globalThis.FileReader = original }
})

test('AI persistent history handles MATCH_UPDATED deduplication and cleanup without mixing Member notifications', async () => {
  const fake = client('https://ai.example.test', () => ({ notifications: [{ id: 'ai-note', recipientId: 'user-A', type: 'MATCH_UPDATED', title: 'AI match', message: 'Found', link: '/matches', isRead: false }], unreadCount: 1, nextCursor: null }))
  const history = notifications.startHistory('user-A', fake.api)
  const settle = async () => { for (let i = 0; i < 10; i++) await new Promise(resolve => setImmediate(resolve)) }
  await settle()
  assert.equal(history.snapshot().unreadCount, 1)
  const count = fake.requests.length
  history.onEvent({ type: 'MATCH_UPDATED', event_id: 'event-one' })
  await settle()
  history.onEvent({ type: 'MATCH_UPDATED', event_id: 'event-one' })
  await settle()
  assert.equal(fake.requests.length, count + 1)
  assert.equal(notifications.notificationPath('/reports/member-or-ai-id'), '/ai-lab/reports')
  assert.equal(notifications.notificationPath('/matches'), '/matches')
  assert.equal(notifications.notificationPath('/claims'), null)
  assert.equal(notifications.notificationPath('https://evil.test'), null)
  assert.equal(notifications.getHistory('user-B'), undefined)
  history.stop()
  history.onEvent({ type: 'MATCH_UPDATED', event_id: 'after-logout' })
  await settle()
  assert.equal(fake.requests.length, count + 1)
  assert.equal(notifications.getHistory('user-A'), undefined)
  assert(fake.requests.every(r => r.url === '/ui/notifications'))
})

test('realtime obtains fresh tickets, reconnects after close and offline, ignores stale socket events', async t => {
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  const oldNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const oldSocket = globalThis.WebSocket
  const network = new EventTarget()
  const online = { onLine: true }
  Object.defineProperty(globalThis, 'window', { configurable: true, value: network })
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: online })
  const sockets = []
  class Socket {
    static CONNECTING = 0; static OPEN = 1; static CLOSED = 3
    readyState = 0
    constructor(url) { this.url = url; sockets.push(this) }
    open() { this.readyState = 1; this.onopen?.() }
    close() { this.readyState = 3; this.onclose?.() }
  }
  globalThis.WebSocket = Socket
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const settle = async () => { for (let i = 0; i < 5; i++) await new Promise(resolve => setImmediate(resolve)) }
  let tickets = 0, connects = 0, onlineCalls = 0
  const events = []
  const stop = startRealtimeConnection({
    api: { post: async path => { assert.equal(path, '/ui/ws-ticket'); return { data: { ticket: 'ticket-' + ++tickets } } } },
    url: 'wss://socket.example.test/chat',
    onEvent: event => events.push(event),
    onConnected: () => connects++,
    onOnline: () => onlineCalls++,
  })
  try {
    await settle()
    assert.equal(sockets.length, 1)
    assert.equal(new URL(sockets[0].url).searchParams.get('ticket'), 'ticket-1')
    sockets[0].open()
    assert.equal(connects, 1)
    sockets[0].onmessage({ data: JSON.stringify({ type: 'MATCH_UPDATED', event_id: 'one' }) })
    const stale = sockets[0].onmessage
    sockets[0].close()
    t.mock.timers.tick(1000)
    await settle()
    assert.equal(tickets, 2)
    assert.equal(sockets.length, 2)
    sockets[1].open()
    network.dispatchEvent(new Event('online'))
    assert.equal(tickets, 2)
    online.onLine = false
    network.dispatchEvent(new Event('offline'))
    assert.equal(sockets[1].readyState, Socket.CLOSED)
    t.mock.timers.tick(60_000)
    assert.equal(tickets, 2)
    online.onLine = true
    network.dispatchEvent(new Event('online'))
    await settle()
    assert.equal(tickets, 3)
    sockets[2].open()
    stale({ data: JSON.stringify({ type: 'MATCH_UPDATED', event_id: 'stale' }) })
    assert.equal(events.length, 1)
    assert.equal(connects, 3)
    assert.equal(onlineCalls, 2)
    stop()
    network.dispatchEvent(new Event('online'))
    t.mock.timers.tick(60_000)
    assert.equal(tickets, 3)
    assert.equal(sockets[2].readyState, Socket.CLOSED)
    // A fresh session that never completes its handshake must keep retrying
    // with fresh tickets, including after the former five-failure limit.
    const retryStop = startRealtimeConnection({
      api: { post: async () => ({ data: { ticket: 'ticket-' + ++tickets } }) },
      url: 'wss://socket.example.test/chat',
      onEvent: () => {}, onConnected: () => {}, onOnline: () => {},
    })
    try {
      await settle()
      for (const delay of [1000, 2000, 4000, 8000, 16000, 30000]) {
        t.mock.timers.tick(15_000)
        t.mock.timers.tick(delay)
        await settle()
      }
      assert.equal(tickets, 10)
      assert.equal(sockets.filter(socket => socket.readyState !== Socket.CLOSED).length, 1)
    } finally { retryStop() }
  } finally {
    stop()
    t.mock.timers.reset()
    globalThis.WebSocket = oldSocket
    if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow); else delete globalThis.window
    if (oldNavigator) Object.defineProperty(globalThis, 'navigator', oldNavigator); else delete globalThis.navigator
  }
})

test('persistent notification reads, read-all and new events refresh the same stored feed', async () => {
  let rows = [{ id: 'first', recipientId: 'user-A', type: 'MATCH_UPDATED', title: 'Match', message: 'Found', link: '/matches', isRead: false }]
  const fake = client('https://ai.example.test', request => {
    if (request.method === 'patch') {
      if (request.url.endsWith('/read-all')) rows = rows.map(row => ({ ...row, isRead: true }))
      else rows = rows.map(row => request.url.includes('/' + row.id + '/') ? { ...row, isRead: true } : row)
      return { nextCursor: null }
    }
    return { notifications: rows, unreadCount: rows.filter(row => !row.isRead).length, nextCursor: null }
  })
  const settle = async () => { for (let i = 0; i < 10; i++) await new Promise(resolve => setImmediate(resolve)) }
  const history = notifications.startHistory('user-A', fake.api)
  try {
    await settle()
    assert.equal(history.snapshot().unreadCount, 1)
    assert.equal(await history.read('first'), true)
    assert.equal(history.snapshot().unreadCount, 0)
    rows = [...rows, { ...rows[0], id: 'second', isRead: false }]
    assert.equal(history.onEvent({ type: 'MATCH_UPDATED', event_id: 'new' }), true)
    assert.equal(history.onEvent({ type: 'MATCH_UPDATED', event_id: 'new' }), false)
    await settle()
    assert.equal(history.snapshot().unreadCount, 1)
    assert.equal(history.snapshot().notifications.length, 2)
    assert.equal(await history.readAll(), true)
    assert.equal(history.snapshot().unreadCount, 0)
  } finally { history.stop() }
  const reloaded = notifications.startHistory('user-A', fake.api)
  await settle()
  assert.equal(reloaded.snapshot().notifications.length, 2)
  assert.equal(reloaded.snapshot().unreadCount, 0)
  reloaded.stop()
})

test('home merges two Member feeds by reportId and sorts by newest createdAt', () => {
  const old = { reportId: 'old', createdAt: '2026-01-01T00:00:00Z', type: 'LOST' }
  const recent = { reportId: 'new', createdAt: '2026-02-01T00:00:00Z', type: 'FOUND' }
  assert.deepEqual(mergeMemberReports([old, recent, old]).map(item => item.reportId), ['new', 'old'])
})

test('documented HTTP failures retain status and safe actionable error messages', async () => {
  const { toApiError } = await load('services/api/apiError')
  for (const status of [400, 401, 403, 404, 409, 413, 415, 500, 503]) {
    const error = toApiError(new axios.AxiosError('internal secret', undefined, undefined, undefined, { status, data: { message: 'internal secret' } }))
    assert.equal(error.status, status)
    assert(error.message.length > 10)
    assert(!error.message.includes('internal secret'))
  }
})
