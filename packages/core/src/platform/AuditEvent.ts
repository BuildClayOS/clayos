export interface AuditEvent {
  readonly id: string
  readonly message: string
  readonly data?: Record<string, unknown>
  readonly createdAt: string
}
