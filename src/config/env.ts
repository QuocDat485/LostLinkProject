const timeout = Number(import.meta.env.VITE_API_TIMEOUT || 15_000)

export const env = {
  // API mode must be explicitly selected while migration is incomplete.
  useMock: import.meta.env.VITE_USE_MOCK !== 'false',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || '',
  apiTimeout: Number.isFinite(timeout) && timeout > 0 ? timeout : 15_000,
  wsUrl: import.meta.env.VITE_WS_URL?.trim() || '',
} as const
