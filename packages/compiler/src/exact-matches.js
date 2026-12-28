const CANDIDATES = [0, 1, 2]

/** Expands a CLDR sample such as `3`, `1c6`, `2~4` or `0.0~1.5` to its numerical values. */
function sampleValues(sample) {
  const [start, end] = sample.split('~')
  if (!end) return [Number(start.replace('c', 'e'))]
  const scale = 10 ** (start.split('.')[1] ?? '').length
  const first = Math.round(start * scale)
  const length = Math.round(end * scale) - first + 1
  return Array.from({ length }, (_, i) => (first + i) / scale)
}

/** Finds the candidates that together match all of `samples`, or `null` if some value is left out. */
function coveringValues(samples) {
  if (/…|\.\.\./.test(samples)) return null
  const values = new Set(
    samples
      .split(',')
      .map(sample => sample.trim())
      .filter(Boolean)
      .flatMap(sampleValues)
  )
  const matches = CANDIDATES.filter(value => values.has(value))
  return matches.length === values.size ? matches : null
}

/** Finds the exact values that make a plural category redundant, from the samples of its CLDR rule. */
export function getExactMatches(type, rule) {
  const integers = rule.match(/@integer([^@]*)/)?.[1] ?? ''
  const decimals = rule.match(/@decimal([^@]*)/)?.[1] ?? ''

  const integer = coveringValues(integers)
  if (!integer) return null
  // Ordinal rules have no decimal samples, even if they match decimals.
  if (type === 'ordinal') return { integer }
  const number = coveringValues(`${integers},${decimals}`)
  return number ? { integer, number } : { integer }
}
