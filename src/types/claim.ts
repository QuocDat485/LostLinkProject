export type ClaimStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'

export type HandoverStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'

export interface CreateClaimInput {
  reportId: string
  claimantId: string

  itemFeatures: string
  uniqueFeatures: string
  lostDate?: string
  estimatedTime?: string
  lastSeenLocation: string
  circumstances?: string

  evidence?: File

  acceptedDeclaration: boolean
}

export interface Claim extends CreateClaimInput {
  id: string
  ownerId?: string
  status: ClaimStatus
  createdAt: string
  updatedAt: string
  rejectionReason?: string

  // Handover information
  finderConfirmedAt?: string
  claimantConfirmedAt?: string
  completedAt?: string
}
