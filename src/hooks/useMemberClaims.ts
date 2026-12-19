import { useQuery, useQueryClient } from '@tanstack/react-query'
import { memberKey } from './useMember'
import { memberService } from '../services/memberService'
import type { MemberClaimDetail } from '../services/memberService'
import { resolveBusinessHandover } from '../services/businessHandover'
import type { KnownHandover } from '../services/businessHandover'

export const claimDetailKey = (id: string) => [...memberKey, 'claim', id] as const
const sessionKey = (id: string) => ['lostlink', 'business-handover-session', id] as const

export function useClaimDetail(id: string) {
  return useQuery({ queryKey: claimDetailKey(id), queryFn: ({ signal }) => memberService.claimDetail(id, signal), enabled: !!id, refetchOnMount: 'always', refetchOnWindowFocus: true })
}

// This account-scoped cache only remembers IDs returned by Business API.
// It is deliberately not persisted across login/reload.
export function useKnownHandover(claimId: string, claim?: MemberClaimDetail) {
  const cache = useQueryClient()
  const local = useQuery<KnownHandover | null>({ queryKey: sessionKey(claimId), queryFn: () => null, enabled: false, gcTime: Infinity })
  const known = resolveBusinessHandover(claim, local.data)
  return {
    known,
    remember: (value: KnownHandover) => cache.setQueryData(sessionKey(claimId), value),
    forget: () => cache.setQueryData(sessionKey(claimId), null),
  }
}
