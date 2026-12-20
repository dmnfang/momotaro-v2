// Game rules in one place so they are easy to tune.

export const ONI_VALUE = -7            // regular Oni (was -10)
export const GIANT_ONI_VALUE = -10     // Bonus mode Oni
export const GOLD_VALUE = 7            // Bonus mode golden Momotaro
export const GOLD_TILE_COUNT = 7       // Bonus board: 7 golden Momotaros + 2 giant Onis
export const GIANT_ONI_COUNT = 2
export const OMAMORI_POINTS = 7        // Rare omamori card also gives points

// Normal board: a team gets the "Oni goes last" help when the leader's score
// is at least this much higher than the team's (1.3 = leader is 30% ahead).
export const HELP_LEAD_RATIO = 1.3

// The first N flips can never be an Oni.
export const SAFE_FLIPS = 2

export function teamNeedsHelp(teams, teamIndex) {
  const leaderScore = Math.max(...teams.map(t => t.score))
  const myScore = teams[teamIndex].score
  return leaderScore > 0 && leaderScore > myScore * HELP_LEAD_RATIO
}
