/** Generates an RFC 4122 UUID v4, including on non-secure browser origins. */
export function randomUUID(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  if (typeof crypto.getRandomValues !== 'function') {
    throw new Error('Web Crypto is not available for UUID generation')
  }

  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const byte6 = bytes[6]
  const byte8 = bytes[8]
  if (byte6 === undefined || byte8 === undefined) {
    throw new Error('Web Crypto getRandomValues returned insufficient bytes')
  }
  bytes[6] = (byte6 & 0x0f) | 0x40
  bytes[8] = (byte8 & 0x3f) | 0x80

  const hex = [...bytes]
    .map(byte => byte.toString(16).padStart(2, '0'))
    .join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}
