import { W, H } from './levels'
// Tables that play the same from both ends. Each lists two starting places on
// the left. The right side gets the same two turned halfway round, and nobody
// can see an opponent from any of them.
export const arenas: { stage: number; places: [number, number][] }[] = [
  { stage: 1, places: [[1.75, 1.75], [1.75, 10.75]] },
  { stage: 2, places: [[1.75, 1.75], [1.75, 11.25]] },
  { stage: 8, places: [[8.25, 2.75], [2.75, 14.75]] },
  { stage: 22, places: [[1.75, 3.25], [5.25, 15.25]] },
  { stage: 24, places: [[1.75, 3.25], [6.25, 15.25]] },
]
export const goal = 3
export const seconds = 90
export type Battle = {
  // Each player's side. Without teams everyone is their own side.
  sides: number[]
  teams: boolean
  // -1 plays every arena in turn.
  arena: number
  round: number
  wins: number[]
  // The last round's winning side, or -1 for a draw.
  winner: number
}
export function newBattle(players: number, teams: boolean, arena: number): Battle {
  const sides = Array.from({ length: players }, (_, i) => (teams && players === 4 ? Number(i > 1) : i))
  return {
    sides,
    teams: teams && players === 4,
    arena,
    round: 0,
    wins: Array.from({ length: Math.max(...sides) + 1 }, () => 0),
    winner: -1,
  }
}
export const arenaFor = (b: Battle, round = b.round) => arenas[b.arena < 0 ? round % arenas.length : b.arena]
// Ends swap every round so no side keeps an advantage.
export function place(b: Battle, seat: number): [number, number] {
  const two = b.wins.length === 2,
    row = two ? b.sides.slice(0, seat).filter((s) => s === b.sides[seat]).length : ((seat + b.round) >> 1) % 2,
    right = ((two ? b.sides[seat] : seat) + b.round) % 2 === 1
  const [x, y] = arenaFor(b).places[row]
  return right ? [W - x, H - y] : [x, y]
}
