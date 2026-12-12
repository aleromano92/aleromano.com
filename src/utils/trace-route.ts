import { trace } from '@opentelemetry/api';

export function nameRequestSpanAfterRoute(method: string, routePattern: string): void {
  const span = trace.getActiveSpan();
  if (!span) return;
  span.setAttribute('http.route', routePattern);
  span.updateName(`${method} ${routePattern}`);
}
