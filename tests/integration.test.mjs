import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

// Load the same TS services with explicit test environment values, without a server.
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
const load = createLoader()
const { backend } = await load('services/api/backend')
const upload = await load('services/api/s3Upload')
const { WebSocketClient } = await load('services/api/websocketClient')
const { createApiClient } = await load('services/api/apiClient')
const { toApiError } = await load('services/api/apiError')

test('mock adapter runs report, match, search, claim, chat and two-way handover together', async () => {
  const base = { title: 'Integration test wallet', category: 'Ví & phụ kiện',
    location: 'Thư viện', description: 'Black wallet', occurredDate: '2026-01-01' }
  const found = await backend.createReport({ ...base, type: 'FOUND', ownerId: 'integration-A' })
  const lost = await backend.createReport({ ...base, type: 'LOST', ownerId: 'integration-B' })
  assert((await backend.getMyReports('integration-A')).some(item => item.id === found.id))
  assert((await backend.searchReports('wallet', 'FOUND')).some(item => item.id === found.id))
  assert((await backend.getMyMatches('integration-B')).some(item =>
    item.sourceReport.id === lost.id && item.matchedReport.id === found.id))
  const request = await backend.createClaim({ reportId: found.id, claimantId: 'integration-B',
    itemFeatures: 'Black', uniqueFeatures: 'Initials', lastSeenLocation: 'Thư viện',
    acceptedDeclaration: true })
  assert((await backend.getNotifications('integration-A')).some(item => item.type === 'CLAIM_RECEIVED'))
  assert.equal((await backend.getReportPermission(found.id, 'integration-A')).allowed, false)
  await assert.rejects(backend.deleteReport(found.id, 'integration-A'))
  await backend.reviewClaim(request.id, 'integration-A', 'APPROVED')
  assert.deepEqual(await backend.getReportClaimState(found.id, 'integration-B'),
    { alreadyClaimed: true, alreadyApproved: true })
  assert((await backend.getConversations('integration-B')).some(item => item.id === request.id))
  await backend.sendMessage({ conversationId: request.id, senderId: 'integration-A', content: 'Library at 10?' })
  await backend.sendMessage({ conversationId: request.id, senderId: 'integration-B', content: 'Yes, thank you!' })
  assert.equal((await backend.getMessages(request.id, 'integration-B')).length, 2)
  await backend.confirmHandover(request.id, 'integration-A')
  assert.equal((await backend.getReportById(found.id)).status, 'OPEN')
  await backend.confirmHandover(request.id, 'integration-B')
  assert.equal((await backend.getReportById(found.id)).status, 'COMPLETED')
  await assert.rejects(backend.sendMessage({ conversationId: request.id, senderId: 'integration-B', content: 'Closed' }))
  assert.equal((await backend.getMessages(request.id, 'integration-A')).length, 2)
  assert((await backend.getNotifications('integration-B')).some(item => item.type === 'HANDOVER_COMPLETED'))
  await backend.markAllNotificationsRead('integration-B')
  assert.equal(await backend.getUnreadCount('integration-B'), 0)
})

test('unimplemented API mode rejects every operation rather than returning mock data', async () => {
  const { backend: api } = await createLoader(false)('services/api/backend')
  for (const operation of Object.values(api)) {
    await assert.rejects(operation(), error => error.code === 'API_NOT_IMPLEMENTED')
  }
})

test('API client refreshes its token per request and rejects unauthorized destinations', async () => {
  let token = 'account-A'
  const client = createApiClient('https://api.example.test/v1', async () => token)
  const sent = []
  client.defaults.adapter = async config => {
    sent.push(config)
    return { data: [], status: 200, statusText: 'OK', headers: {}, config }
  }
  await client.get('/reports')
  assert.equal(sent[0].headers.get('Authorization'), 'Bearer account-A')
  token = 'account-B'
  await client.get('/reports')
  assert.equal(sent[1].headers.get('Authorization'), 'Bearer account-B')
  token = undefined
  await client.get('/public', { headers: { Authorization: 'stale' } })
  assert.equal(sent[2].headers.get('Authorization'), undefined)
  for (const url of ['https://other.example.test/x', '//other.example.test/x', '/\\other']) {
    await assert.rejects(client.get(url), error => error.code === 'INVALID_API_TARGET')
  }
  await assert.rejects(client.get('/x', { baseURL: 'https://other.example.test' }))
  const unconfigured = createApiClient('', async () => 'token')
  await assert.rejects(unconfigured.get('/x'), error => error.code === 'API_NOT_CONFIGURED')
  assert.equal(sent.length, 3)
})

test('API failures map to user-facing errors without exposing backend details', async () => {
  const client = createApiClient('https://api.example.test', async () => undefined)
  client.defaults.adapter = async config => {
    throw { isAxiosError: true, config, response: { status: 401, data: 'private backend details' } }
  }
  await assert.rejects(client.get('/private'), error => error.code === 'UNAUTHORIZED' && error.status === 401)
  assert.equal(toApiError({ isAxiosError: true, code: 'ECONNABORTED' }).code, 'TIMEOUT')
  assert.equal(toApiError({ isAxiosError: true }).code, 'NETWORK_ERROR')
})

test('upload validates files, target URL and signed headers before making requests', async () => {
  const png = new File(['test'], 'test.png', { type: 'image/png' })
  assert.deepEqual(upload.createUploadRequest(png, 'REPORT_IMAGE'), {
    fileName: 'test.png', contentType: 'image/png', fileSize: 4, purpose: 'REPORT_IMAGE',
  })
  for (const file of [new File([], 'empty.png', { type: 'image/png' }),
    new File(['x'], 'test.txt', { type: 'text/plain' }),
    new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })]) {
    assert.throws(() => upload.validateImage(file))
  }
  const originalFetch = globalThis.fetch
  let calls = 0
  globalThis.fetch = async () => { calls++; return new Response(null, { status: 200 }) }
  try {
    for (const signed of [
      { uploadUrl: 'http://storage.example.test/x', objectKey: 'x' },
      { uploadUrl: 'https://user:password@storage.example.test/x', objectKey: 'x' },
      { uploadUrl: 'https://storage.example.test/x', objectKey: '' },
      { uploadUrl: 'https://storage.example.test/x', objectKey: 'x', headers: { Authorization: 'token' } },
      { uploadUrl: 'https://storage.example.test/x', objectKey: 'x', headers: { Cookie: 'session' } },
      { uploadUrl: 'https://storage.example.test/x', objectKey: 'x', headers: { 'Content-Type': 'image/jpeg' } },
    ]) await assert.rejects(upload.uploadToS3(png, signed))
    assert.equal(calls, 0)
  } finally { globalThis.fetch = originalFetch }
})

test('presigned upload sends only file/signed headers and handles errors and cancellation', async () => {
  const file = new File(['image'], 'test.png', { type: 'image/png' })
  const signed = { uploadUrl: 'https://storage.example.test/x?signature=test', objectKey: 'images/x' }
  const originalFetch = globalThis.fetch
  try {
    globalThis.fetch = async (url, options) => {
      assert.equal(url, signed.uploadUrl)
      assert.equal(options.method, 'PUT')
      assert.equal(options.body, file)
      assert.equal(options.credentials, 'omit')
      assert.equal(options.redirect, 'error')
      assert.equal(options.headers.get('Authorization'), null)
      assert.equal(options.headers.get('Content-Type'), 'image/png')
      return new Response(null, { status: 200 })
    }
    assert.equal(await upload.uploadToS3(file, signed), 'images/x')
    globalThis.fetch = async () => new Response(null, { status: 403 })
    await assert.rejects(upload.uploadToS3(file, signed), error => error.code === 'UPLOAD_FAILED')
    globalThis.fetch = async () => { throw new TypeError('offline') }
    await assert.rejects(upload.uploadToS3(file, signed), error => error.code === 'UPLOAD_NETWORK_ERROR')
    const controller = new AbortController()
    controller.abort()
    const cancelled = new DOMException('Aborted', 'AbortError')
    globalThis.fetch = async () => { throw cancelled }
    await assert.rejects(upload.uploadToS3(file, signed, controller.signal), error => error === cancelled)
  } finally { globalThis.fetch = originalFetch }
})

test('WebSocket lifecycle validates destination, ignores stale handlers and parses JSON', () => {
  const OriginalSocket = globalThis.WebSocket
  const sockets = []
  class FakeSocket {
    static OPEN = 1
    static CONNECTING = 0
    readyState = 0
    sent = []
    constructor() { sockets.push(this) }
    close() { this.readyState = 3 }
    send(data) { this.sent.push(data) }
  }
  globalThis.WebSocket = FakeSocket
  try {
    const events = [], errors = [], statuses = []
    const client = new WebSocketClient({ url: 'wss://socket.example.test/chat',
      onEvent: event => events.push(event), onError: error => errors.push(error),
      onStatusChange: status => statuses.push(status) })
    assert.throws(() => client.send({ action: 'test' }), error => error.code === 'WS_NOT_CONNECTED')
    for (const url of ['ws://socket.example.test/chat', 'wss://other.example.test/chat', 'wss://socket.example.test/other']) {
      assert.throws(() => new WebSocketClient({ url, onEvent() {} }).connect())
    }
    client.connect()
    client.connect()
    assert.equal(sockets.length, 1)
    const socket = sockets[0]
    socket.readyState = 1
    socket.onopen()
    assert.equal(client.getStatus(), 'CONNECTED')
    client.send({ action: 'test' })
    assert.deepEqual(JSON.parse(socket.sent[0]), { action: 'test' })
    socket.onmessage({ data: '{"type":"test"}' })
    socket.onmessage({ data: 'invalid' })
    socket.onmessage({ data: new Blob(['binary']) })
    assert.deepEqual(events, [{ type: 'test' }])
    assert.equal(errors.length, 1)
    const stale = socket.onmessage
    client.disconnect()
    assert.equal(client.getStatus(), 'DISCONNECTED')
    stale({ data: '{"stale":true}' })
    assert.equal(events.length, 1)
    client.connect()
    sockets[1].onerror()
    assert.equal(client.getStatus(), 'ERROR')
    sockets[1].onclose()
    assert.equal(client.getStatus(), 'DISCONNECTED')
    assert(statuses.includes('CONNECTING'))
  } finally { globalThis.WebSocket = OriginalSocket }
})
