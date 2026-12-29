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
NEAR = 260          # metres from the street's middle; beyond that a building is only a shape on the skyline


def local(lat, lon):
    return round((lon - LON) * 111320 * math.cos(math.radians(LAT)), 2), round((lat - LAT) * 111132, 2)


def number(v):
    try:
        return float(str(v).split()[0])
    except (ValueError, IndexError):
        return None


def convert(elements):
    """The map's elements as (plan, far). Stops if a building we model by hand is not there."""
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
