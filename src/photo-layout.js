// Preserve photo order while choosing rows with heights close to the target.
export function photoRows(ratios, width, gap) {
  if (width <= 380) return ratios.map((_, index) => [index]);

  const maxColumns = width <= 600 ? 2 : 3;
  const targetHeight = width / (maxColumns === 2 ? 1.9 : 2.55);
  const best = Array(ratios.length + 1);
  best[ratios.length] = { cost: 0, rows: [] };

  for (let start = ratios.length - 1; start >= 0; start--) {
    const limit = Math.min(maxColumns, ratios.length - start);
    for (let count = limit; count > 0; count--) {
      const end = start + count;
      const row = ratios.slice(start, end);
      const rowWidth = width - gap * (count - 1);
      const height = rowWidth / row.reduce((total, ratio) => total + ratio, 0);
      const cost = Math.log(height / targetHeight) ** 2 + best[end].cost;
      if (!best[start] || cost < best[start].cost - .0001) {
        best[start] = { cost, rows: [row.map((_, i) => start + i), ...best[end].rows] };
      }
    }
  }
  return best[0].rows;
}
