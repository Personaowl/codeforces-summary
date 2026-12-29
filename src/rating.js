// Each boundary is inclusive. The chart uses the rank hue, the first digit
// carries the two-tone styling for the highest ranks.
export const ranks = [
  { min: -Infinity, name: 'Newbie', color: '#808080' },
  { min: 1200, name: 'Pupil', color: '#008000' },
  { min: 1400, name: 'Specialist', color: '#03a89e' },
  { min: 1600, name: 'Expert', color: '#0000ff' },
  { min: 1900, name: 'Candidate Master', color: '#aa00aa' },
  { min: 2100, name: 'Master', color: '#ff8c00' },
  { min: 2300, name: 'International Master', color: '#ff8c00' },
  { min: 2400, name: 'Grandmaster', color: '#ff0000' },
  { min: 2600, name: 'International Grandmaster', color: '#ff0000' },
  { min: 3000, name: 'Legendary Grandmaster', color: '#ff0000', first: '#000000' },
  { min: 4000, name: 'Tourist', color: '#000000', first: '#ff0000' },
]

export function rankAt(value) {
  return ranks.findLast((rank) => value >= rank.min) ?? ranks[0]
}

export function score(value, unrated = false) {
  if (!Number.isFinite(value)) return '—'
  const rank = rankAt(value)
  const digits = String(value)
  const text = rank.first
    ? `<span style="color:${rank.first}">${digits[0]}</span>${digits.slice(1)}`
    : digits
  return `<span class="score" style="--rank:${rank.color}" title="${unrated ? 'Unrated' : rank.name}">${text}</span>`
}

// Two stops at the same position give a sharp change exactly at the threshold.
export function ratingStops(low, high) {
  let color = rankAt(low).color
  const stops = [[0, color]]
  for (const rank of ranks) {
    if (rank.min <= low || rank.min > high || rank.color === color) continue
    const position = (rank.min - low) / (high - low)
    stops.push([position, color], [position, rank.color])
    color = rank.color
  }
  return [...stops, [1, color]]
}
