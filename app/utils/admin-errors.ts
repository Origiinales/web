export function serverMessage(e: unknown): string | undefined {
  const err = e as { data?: { statusMessage?: string }, statusMessage?: string }
  return err.data?.statusMessage || err.statusMessage || undefined
}
