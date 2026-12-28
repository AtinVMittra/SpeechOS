function levenshtein(a, b) {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)])
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1]
        : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    }
  }
  return dp[m][n]
}

export function computeSimilarity(recognized, target) {
  if (!recognized || !target) return 0
  const dist = levenshtein(recognized.toLowerCase(), target.toLowerCase())
  return 1 - dist / Math.max(recognized.length, target.length, 1)
}

export function gradeSimilarity(score) {
  return score >= 0.85 ? 'A' : score >= 0.65 ? 'B' : score >= 0.35 ? 'C' : 'D'
}
