// Where people go on Library Street. Metres, x east, y north, as in the scene.
/** little knots of people who have stopped to talk: x, y, how many. Everybody else walks round them */
export const KNOTS = [[-27.6, 86.4, 2], [21.2, 57.6, 3], [40.6, 46.2, 2], [62.2, 35.6, 2], [-52.4, 110.6, 3], [-44.6, 62.4, 2], [-13.4, 48.6, 2]]
/** doors: just outside, and a step inside, where the wall hides whoever goes in */
export const DOORS = {
  1274: [[-23.04, 87.99], [-22.1, 89.64]], arcade: [[-13.34, 82.5], [-12.4, 84.15]], vicente: [[2.55, 73.63], [3.47, 75.3]], lelabo: [[25.47, 58.98], [26.4, 60.63]], mootz: [[30.3, 56.25], [31.23, 57.9]], patio: [[43.7, 48.67], [44.64, 50.32]],
  yoga: [[51.98, 44], [52.91, 45.65]], greens: [[57.24, 41.02], [58.18, 42.67]], corner: [[64.86, 36.72], [65.8, 38.37]], ymca: [[-50.98, 117.59], [-50.05, 119.25]] }
/** which shop's hours a door keeps */
export const KEEPS = { arcade: '1274' }
// where people come from and go to: every one of these is out of sight of the terrace
export const ENDS = { 'grand north': [-19.5, 118.5], 'y side': [-31.8, 124], 'farmer west': [-76, 106], 'grand west': [-72, 75.2], 'hudsons north': [-68, 62.4], 'farmer south': [-14.2, 8.5], 'lawn south': [-3.2, 20.5], 'library side': [17, 42.9], 'gratiot north': [82, 45], 'gratiot south': [55.6, 9.8], 'gratiot east': [88.4, 21] }
/** and places on the way */
export const VIA = { lincoln: [-11.6, 45.2], 'by the hedge': [-14.6, 51], lawn: [-19.4, 48.6], curb: [-15.6, 38.6] }
/** ways that go on past the edge of the map, until nobody can see them */
export const ON = { 'farmer west': [[-89, 118]] }
export const ROUTES = [
  ['grand north', 'gratiot north'], ['gratiot north', 'grand north'], ['ymca', 'gratiot north'], ['gratiot north', 'ymca'], ['grand north', 'vicente'], ['vicente', 'farmer south'], ['farmer south', 'mootz'], ['mootz', 'farmer south'], ['mootz', 'y side'], ['lelabo', 'gratiot north'], ['grand west', 'lelabo'],
  ['farmer west', '1274'], ['1274', 'greens'], ['greens', '1274'], ['1274', 'grand north'], ['hudsons north', '1274'], ['arcade', 'vicente'], ['vicente', 'arcade'], ['1274', 'farmer west'], ['yoga', 'grand north'], ['gratiot east', 'yoga'], ['patio', 'gratiot south'], ['gratiot south', 'patio'], ['greens', 'gratiot east'], ['corner', 'grand west'], ['gratiot north', 'corner'], ['gratiot north', 'mootz'],
  ['farmer south', 'grand west'], ['grand west', 'farmer south'], ['ymca', 'farmer south'], ['farmer south', 'ymca'], ['ymca', 'farmer west'], ['y side', 'grand west'], ['hudsons north', 'y side'], ['farmer south', 'hudsons north'], ['farmer west', 'gratiot east'],
  ['lawn south', 'lincoln', 'library side'], ['library side', 'lincoln', 'by the hedge', 'lawn', 'curb', 'lawn south'], ['lawn south', 'curb', 'lawn', 'by the hedge', 'lincoln', 'lawn south'], ['library side', 'corner'], ['greens', 'gratiot south'], ['gratiot south', 'grand north']]
/** whose guests sit at a table */
export const HOST = (s) => s.x < 15 ? 'vicente' : s.food === 'pizza' ? 'mootz' : 'patio'
