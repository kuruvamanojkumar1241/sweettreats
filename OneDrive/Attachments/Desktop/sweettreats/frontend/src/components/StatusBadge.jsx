const VALID_STATUSES = new Set(['placed', 'shipped', 'delivered', 'cancelled'])

export default function StatusBadge({ status }) {
  const normalized = String(status || 'placed').toLowerCase()
  const safeStatus = VALID_STATUSES.has(normalized) ? normalized : 'placed'

  return <span className={`status-badge status-${safeStatus}`}>{safeStatus}</span>
}
