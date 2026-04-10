export const CONSULT_CALL_STATUS = {
  PENDING: 'PENDING',
  RINGING: 'RINGING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED',
  ENDED: 'ENDED',
} as const;

export type ConsultCallStatus =
  (typeof CONSULT_CALL_STATUS)[keyof typeof CONSULT_CALL_STATUS];

export const CONSULT_CALL_STATUS_VALUES = [
  CONSULT_CALL_STATUS.PENDING,
  CONSULT_CALL_STATUS.RINGING,
  CONSULT_CALL_STATUS.ACCEPTED,
  CONSULT_CALL_STATUS.REJECTED,
  CONSULT_CALL_STATUS.CANCELLED,
  CONSULT_CALL_STATUS.ENDED,
] as const;

export const CONSULT_CALL_PENDING_STATUSES = [
  CONSULT_CALL_STATUS.PENDING,
  CONSULT_CALL_STATUS.RINGING,
] as const;

export type ConsultCallPendingStatus =
  (typeof CONSULT_CALL_PENDING_STATUSES)[number];

export const CONSULT_CALL_ACTIVE_STATUSES = [
  CONSULT_CALL_STATUS.PENDING,
  CONSULT_CALL_STATUS.RINGING,
  CONSULT_CALL_STATUS.ACCEPTED,
] as const;

export type ConsultCallActiveStatus =
  (typeof CONSULT_CALL_ACTIVE_STATUSES)[number];

export const CONSULT_CALL_PROVIDER = {
  AGORA: 'AGORA',
} as const;

export type ConsultCallProvider =
  (typeof CONSULT_CALL_PROVIDER)[keyof typeof CONSULT_CALL_PROVIDER];

export const CONSULT_CALL_PROVIDER_VALUES = [
  CONSULT_CALL_PROVIDER.AGORA,
] as const;

export function isPendingConsultCallStatus(
  status: ConsultCallStatus,
): status is ConsultCallPendingStatus {
  return (CONSULT_CALL_PENDING_STATUSES as readonly string[]).includes(status);
}

export function isActiveConsultCallStatus(
  status: ConsultCallStatus,
): status is ConsultCallActiveStatus {
  return (CONSULT_CALL_ACTIVE_STATUSES as readonly string[]).includes(status);
}
