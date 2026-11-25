export const CHAT_TYPES = {
  DIRECT: 'DIRECT',
  GROUP: 'GROUP',
} as const

export const CHAT_TYPE_LABELS = {
  [CHAT_TYPES.DIRECT]: 'Direct',
  [CHAT_TYPES.GROUP]: 'Group',
} as const

export type ChatType = 
  (typeof CHAT_TYPES)[keyof typeof CHAT_TYPES]