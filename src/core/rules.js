// Stars and the result of a finished run.
//
// ★ for reaching the gate, ★ for beating the level's par time, ★ for every lotus seed.
// The secret tò he is a separate collectible: it never costs a star.

export function summarize(run) {
  const level = run.level;
  const time = Math.round(run.t * 100) / 100;
  const seedTotal = level.seeds.length;
  const fast = run.finished && time <= level.par;
  const allSeeds = run.finished && run.seedCount === seedTotal;
  return {
    id: level.id,
    finished: run.finished,
    time,
    par: level.par,
    deaths: run.deaths,
    seeds: run.seedCount,
    seedTotal,
    secret: run.secret,
    fast,
    allSeeds,
    stars: run.finished ? 1 + (fast ? 1 : 0) + (allSeeds ? 1 : 0) : 0,
  };
}
