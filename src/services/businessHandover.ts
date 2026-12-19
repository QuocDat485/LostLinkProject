import type { HandoverState, MemberClaimDetail, MemberReport } from './memberService'

export interface KnownHandover {
  matchId: string
  reportId: string
  state?: HandoverState
}

export function resolveBusinessHandover(claim?: MemberClaimDetail, local?: KnownHandover | null) {
  if (!claim || !['ACCEPTED', 'COMPLETED'].includes(claim.status) || claim.matchId === null) return undefined

  // The session cache is only for an ID returned by accept/confirm on this account.
  // An explicit null in the new GET contract is authoritative.
  const remembered = local?.reportId === claim.reportId ? local : undefined
  const matchId = claim.matchId ?? remembered?.matchId
  if (!matchId) return undefined

  const rememberedState = remembered?.matchId === matchId ? remembered.state : undefined
  const state = claim.handover === null ? undefined
    : claim.handover && (!rememberedState || claim.handover.version >= rememberedState.version)
      ? claim.handover
      : rememberedState

  return { matchId, state }
}

export function handoverView(claim: MemberClaimDetail | undefined, report: MemberReport | undefined, userId: string | undefined, known: ReturnType<typeof resolveBusinessHandover>) {
  const isOwner = !!userId && !!claim && report?.reportId === claim.reportId && report.ownerId === userId
  const isClaimant = !!userId && claim?.claimantId === userId
  const state = known?.state
  const completed = state?.status === 'COMPLETED'
  const alreadyConfirmed = isOwner ? state?.ownerConfirmed : isClaimant ? state?.claimantConfirmed : false
  const progress = state ? (Number(state.ownerConfirmed) + Number(state.claimantConfirmed)) * 50 : undefined
  // Older GET responses can omit the handover object; only an ID actually returned by accept is usable in that session.
  const canConfirm = !!known && claim?.status === 'ACCEPTED' && (isOwner || isClaimant) && !completed && !alreadyConfirmed && (state !== undefined || claim.matchId === undefined && claim.handover === undefined)
  return { isOwner, isClaimant, completed, progress, canConfirm }
}
