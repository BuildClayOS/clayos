export const now = () => new Date().toISOString()

export const id = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`
