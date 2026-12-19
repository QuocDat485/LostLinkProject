const timeout = Number(import.meta.env.VITE_API_TIMEOUT || 15_000)

export const env = {
  // Legacy mock adapters are opt-in.
  useMock: import.meta.env.VITE_USE_MOCK === 'true',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || '',
  memberApiBaseUrl: import.meta.env.VITE_MEMBER_API_BASE_URL?.trim() || import.meta.env.VITE_API_BASE_URL?.trim() || '',
  aiApiBaseUrl: import.meta.env.VITE_AI_API_BASE_URL?.trim() || '',
  apiTimeout: Number.isFinite(timeout) && timeout > 0 ? timeout : 15_000,
  wsUrl: import.meta.env.VITE_WS_URL?.trim() || '',
} as const
