export function getSampleGithubData(username) {
  // Deterministic 53-week sample contribution calendar
  const weeks = [];
  const end = new Date('2026-12-16T00:00:00Z');
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 52 * 7 - start.getUTCDay());

  const cursor = new Date(start);
  for (let w = 0; w < 53; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const dateStr = cursor.toISOString().slice(0, 10);
      // Sample activity concentrated in recent months (Sep-Dec 2026)
      let count = 0;
      if (w >= 38) {
        const seed = (w * 13 + d * 7) % 11;
        if (w >= 46 && w <= 49 && d >= 1 && d <= 5) {
          count = 4 + (seed % 5); // sample streak
        } else if (seed > 4) {
          count = seed - 3;
        }
      }
      contributionDays.push({ contributionCount: count, date: dateStr });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push({ contributionDays });
  }

  const totalContributions = weeks.reduce(
    (sum, wk) => sum + wk.contributionDays.reduce((s, day) => s + day.contributionCount, 0),
    0
  );

  return {
    isSample: true,
    username,
    followers: 3,
    commits: 386,
    pullRequests: 14,
    issues: 9,
    stars: 17,
    repos: 13,
    totalContributions,
    weeks,
    languages: [
      { name: 'TypeScript', size: 44000, color: '#3178c6' },
      { name: 'Python', size: 31000, color: '#3572A5' },
      { name: 'JavaScript', size: 15000, color: '#f1e05a' },
      { name: 'C++', size: 6000, color: '#f34b7d' },
      { name: 'HTML', size: 4000, color: '#e34c26' },
    ],
  };
}
