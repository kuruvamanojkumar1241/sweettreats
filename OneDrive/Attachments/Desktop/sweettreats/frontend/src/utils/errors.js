export const FALLBACK_PRODUCT_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 300 300">
      <rect width="300" height="300" fill="#f7efe4"/>
      <circle cx="150" cy="135" r="56" fill="#eadbc8"/>
      <path d="M110 155 Q150 105 190 155 Z" fill="#8b3a2b"/>
      <text x="150" y="235" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#705b50">SweetTreats</text>
    </svg>`
  )

export const formatPrice = value => {
  const num = Number(value || 0)
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export const getErrorMessage = (data, fallback = 'Something went wrong.') => {
  if (!data) return fallback
  if (typeof data === 'string') return data
  if (typeof data.detail === 'string') return data.detail
  if (typeof data.message === 'string') return data.message

  if (typeof data === 'object') {
    for (const key of Object.keys(data)) {
      const val = data[key]
      if (Array.isArray(val) && val.length > 0) {
        return `${key}: ${val[0]}`
      }
      if (typeof val === 'string') {
        return `${key}: ${val}`
      }
    }
  }
  return fallback
}
