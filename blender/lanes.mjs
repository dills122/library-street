// The lines cars drive on, for plow.py: every half metre of every way, as [x, y]; the way into the garage is not the city's to plow.     node lanes.mjs
import { LANES } from '../live/streets.js'
console.log(JSON.stringify(LANES.flatMap((L) => L.ways.filter((w) => w.name !== 'gratiot garage').map((w) => Array.from({ length: Math.floor(w.path.length * 2) + 1 }, (_, i) => w.path.at(i / 2).map((v) => +v.toFixed(2)))))))
