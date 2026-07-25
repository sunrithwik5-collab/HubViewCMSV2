// Error reporting stub — no external dependency
export function reportError(error: unknown, context: Record<string, unknown> = {}) {
  if (process.env.NODE_ENV !== 'production') {
    console.error('[ErrorBoundary]', error, context);
  }
}
