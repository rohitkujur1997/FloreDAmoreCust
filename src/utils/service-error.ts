export function serviceProblem(error: unknown) {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code).replace(/^(firestore|auth)\//, '') : '';
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  if (code === 'resource-exhausted' || (!code && message.includes('quota exceeded'))) return { title: 'Our café service is temporarily limited', message: 'The café’s online service has reached a usage limit. Please try again later or contact our team. Your password is not the cause, and clearing cache won’t fix this.', reference: 'SERVICE_LIMIT' };
  if (['unavailable', 'deadline-exceeded', 'network-request-failed'].includes(code)) return { title: 'We couldn’t connect', message: 'Check your internet connection and try again. The café service may also be temporarily unavailable.', reference: 'CONNECTION' };
  if (code === 'permission-denied') return { title: 'This information isn’t available', message: 'We couldn’t confirm access to this information. Please contact our café team if this continues.', reference: 'ACCESS' };
  if (['unauthenticated', 'user-token-expired'].includes(code)) return { title: 'Please sign in again', message: 'Your session needs to be renewed. Sign in again with your existing account.', reference: 'SESSION' };
  if (code) return { title: 'Something went wrong', message: 'The café service couldn’t complete your request. Please try again later.', reference: 'SERVICE_ERROR' };
  return null;
}
