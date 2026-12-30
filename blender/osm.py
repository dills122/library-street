"""Fetches the map of the block and the city behind it, and keeps what the scene uses.

  python3 osm.py        writes map/plan.json (near) and map/far.json (the rest)

Data © OpenStreetMap contributors, ODbL. Needs no Blender.
"""
import json
import math
import os
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
LAT, LON = 42.3338, -83.0471
BOXES = ('-83.0510,42.3310,-83.0430,42.3370', '-83.0580,42.3370,-83.0420,42.3460', '-83.0430,42.3325,-83.0320,42.3450')      # the block, north, northeast
NAMED = {'1274': 469336101, '1260': 469336098, '1250': 469336125, 'garage': 249261813, 'library': 68997032, 'ymca': 69349712, 'hudsons': 1105871813, 'tower': 1105871812, 'queens': 69349725}
SHAPE = {           # where each one's middle is, in metres, and how many square metres it covers: how we notice that somebody redrew it
    '1274': (-12.6, 100.8, 660), '1260': (2.5, 92.3, 420), '1250': (15.5, 85., 506), 'garage': (41.2, 94., 4940), 'library': (22.4, 16.8, 1314), 'ymca': (-46.6, 156.6, 2937), 'hudsons': (-63.7, 16.5, 5415), 'tower': (-27.7, -45.9, 2044), 'queens': (-81.1, 84.6, 542)}
TOWER = {1565621013: (-5.7, -33.2, 495), 1565621014: (-52., -59.9, 332), 1565621015: (-42.9, -54.6, 308), 1565621016: (-34.4, -49.7, 293), 1565621017: (-17.3, -39.8, 318), 1565621018: (-26., -44.9, 297)}      # the tower's steps, the same way
TRACK = (93.42, 6.28)       # where the stretch of People Mover track through the picture begins
NEAR = 260          # metres from the street's middle; beyond that a building is only a shape on the skyline


def local(lat, lon):
    return round((lon - LON) * 111320 * math.cos(math.radians(LAT)), 2), round((lat - LAT) * 111132, 2)


def number(v):
    try:
        return float(str(v).split()[0])
    except (ValueError, IndexError):
        return None


def middle(p):
    """An outline's middle and area."""
    t = [(a, b, a[0] * b[1] - b[0] * a[1]) for a, b in zip(p, p[1:] + p[:1])]; s = sum(q[2] for q in t) or 1e-9
    return sum((a[0] + b[0]) * k for a, b, k in t) / s / 3, sum((a[1] + b[1]) * k for a, b, k in t) / s / 3, abs(s) / 2


def changed(plan):
    """What we model by hand that the map no longer shows the way we know it, by name."""
    out, by = [], {b['id']: b for b in plan['buildings']}
    for name, i, was in [(n, NAMED[n], SHAPE[n]) for n in NAMED] + [('a step of the tower', i, w) for i, w in TOWER.items()]:
        if i not in by:
            out.append(f'{name} ({i}) is not a building any more')
            continue
        x, y, area = middle(by[i]['pts']); off = math.dist((x, y), was[:2])
        if abs(area / was[2] - 1) > .05:
            out.append(f'{name} ({i}) covers {area:.0f} m² instead of {was[2]}')
        elif off > 1.5:
            out.append(f'{name} ({i}) has moved {off:.0f} m')
        elif name not in NAMED and i != 1565621013 and not by[i]['height']:
            out.append(f'{name} ({i}) has lost its height')
    if not any(math.dist(r[0], TRACK) < .2 and sum(map(math.dist, r, r[1:])) > 420 for r in plan['rails']):
        out.append("the People Mover's track no longer begins at " + str(TRACK))
    return out


def convert(elements):
    """The map's elements as (plan, far). Stops if a building we model by hand is not there, or not as we know it."""
    nodes = {e['id']: e for e in elements if e['type'] == 'node'}
    ways = {e['id']: e for e in elements if e['type'] == 'way'}
    lost = [f'{name} ({i})' for name, i in NAMED.items() if i not in ways]
    if lost:
        raise SystemExit('OpenStreetMap no longer has: ' + ', '.join(lost) + '. Look it up and change NAMED in osm.py.')
    tags = {i: dict(w.get('tags', {})) for i, w in ways.items()}
    for r in elements:                                  # a building with a courtyard: its outer line carries the tags
        if r['type'] == 'relation' and 'building' in r.get('tags', {}):
            for m in r['members']:
                if m['type'] == 'way' and m['role'] == 'outer' and m['ref'] in tags:
                    tags[m['ref']] = {**r['tags'], **tags[m['ref']]}
    plan, far = dict(buildings=[], roads=[], greens=[], trees=[], rails=[], crossings=[]), []
    for i in sorted(ways):
        t, pts = tags[i], [local(nodes[k]['lat'], nodes[k]['lon']) for k in ways[i]['nodes'] if k in nodes]
        if len(pts) < 2:
            continue
        away = min(math.hypot(x - 10, y - 60) for x, y in pts)
        if 'building' in t or 'building:part' in t:
            pts = pts[:-1] if pts[0] == pts[-1] else pts
            if len(pts) > 2:
                b = dict(id=i, name=t.get('name', ''), number=t.get('addr:housenumber', ''), levels=number(t.get('building:levels')), height=number(t.get('height')), part='building' not in t, pts=pts)
                (plan['buildings'] if away < NEAR else far).append(b)
        elif t.get('footway') == 'crossing' and away < NEAR:
            plan['crossings'].append(pts)
        elif 'highway' in t and t['highway'] not in ('footway', 'cycleway', 'steps', 'path', 'corridor') and away < NEAR:
            plan['roads'].append(dict(id=i, name=t.get('name', ''), kind=t['highway'], oneway=t.get('oneway') == 'yes', lanes=number(t.get('lanes')), surface=t.get('surface', ''), pts=pts))
        elif (t.get('landuse') == 'grass' or t.get('leisure') in ('park', 'garden')) and away < NEAR:
            plan['greens'].append(dict(id=i, name=t.get('name', ''), pts=pts))
        elif t.get('railway') == 'light_rail' and away < NEAR:
            plan['rails'].append(pts)
    plan['trees'] = [local(n['lat'], n['lon']) for _, n in sorted(nodes.items()) if n.get('tags', {}).get('natural') == 'tree' and math.dist(local(n['lat'], n['lon']), (10, 60)) < NEAR]
    wrong = changed(plan)
    if wrong:
        raise SystemExit('OpenStreetMap was redrawn: ' + '; '.join(wrong) + '. Compare it with the street, then change osm.py and whatever is built on it. Nothing was written.')
    return plan, far


def fetch():
    out, seen = [], set()
    for box in BOXES:
        q = urllib.request.Request('https://api.openstreetmap.org/api/0.6/map.json?bbox=' + box, headers={'User-Agent': 'library-street-map/1.0'})
        for e in json.load(urllib.request.urlopen(q, timeout=60))['elements']:
            if (e['type'], e['id']) not in seen:
                seen.add((e['type'], e['id']))
                out.append(e)
    return out


if __name__ == '__main__':
    plan, far = convert(fetch())
    os.makedirs(f'{HERE}/map', exist_ok=True)
    for name, data in (('plan', plan), ('far', far)):
        with open(f'{HERE}/map/{name}.json', 'w') as f:
            json.dump(data, f, separators=(',', ':'))
    print({k: len(v) for k, v in plan.items()}, 'far', len(far))
