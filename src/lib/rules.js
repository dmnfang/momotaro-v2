// Game rules in one place so they are easy to tune.

export const ONI_VALUE = -7            // regular Oni (was -10)
export const GIANT_ONI_VALUE = -10     // Bonus mode Oni
export const GOLD_VALUE = 7            // Bonus mode golden Momotaro
export const GOLD_TILE_COUNT = 7       // Bonus board: 7 golden Momotaros + 2 giant Onis
export const GIANT_ONI_COUNT = 2
export const OMAMORI_POINTS = 7        // Rare omamori card also gives points
export const RARE_POINTS = 15          // Rare points card
export const BONUS_RARE_POINTS = 21    // Rare points card while Bonus is on
// While Bonus is on, the Rare omamori is worth the same as the points card (+21),
// so it is never a letdown if Bonus turns out to be the last round.
export const BONUS_OMAMORI_POINTS = BONUS_RARE_POINTS

// Normal board: a team gets the "Oni goes last" help when the leader's score
// is at least this much higher than the team's (1.3 = leader is 30% ahead).
export const HELP_LEAD_RATIO = 1.3

// The first N flips can never be an Oni.
export const SAFE_FLIPS = 2
// A team that qualifies for help (see teamNeedsHelp) gets a longer safe run on the normal board.
export const SAFE_FLIPS_HELP = 4

export function teamNeedsHelp(teams, teamIndex) {
  const leaderScore = Math.max(...teams.map(t => t.score))
  const myScore = teams[teamIndex].score
  return leaderScore > 0 && leaderScore > myScore * HELP_LEAD_RATIO
}
