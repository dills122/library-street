"""Where things are: outlines, fronts, viewpoints, the sun, and what must stay visible. Metres; x east, y north, z up."""
import datetime as dt
import json
import math
import os

from kit import ccw, wall
from osm import LAT, LON, NAMED

HERE = os.path.dirname(os.path.abspath(__file__))


def read(name):
    with open(f'{HERE}/map/{name}.json') as f:
        return json.load(f)


PLAN, FAR = read('plan'), read('far')
BY = {b['id']: b for b in PLAN['buildings'] + FAR}
LIBRARY_ST, GRAND = (-.5, -.866), (-.866, .5)       # the way a front faces: onto Library Street, onto Grand River
HEIGHT = {'1274': 27., '1260': 15.4, '1250': 24.7, 'garage': 33.2, 'library': 11.7, 'ymca': 22., 'hudsons': 70.7, 'tower': 208.9, 'queens': 9.}     # to the top of the wall; partly estimated from floor counts

TERRACE = (2, -28.5, 51.7)
CAMS = {        # stand, look at, width of view in degrees, vertical shift
    'view': (TERRACE, (18.5, 82, 17.5), 80, 0),
    'king': (TERRACE, (-20, 87, 14.5), 21, 0), 'vicente': (TERRACE, (8.5, 71.5, 5.2), 10.5, 0), 'shops': (TERRACE, (43, 50, 7), 31, 0), 'lawn': (TERRACE, (-3.5, 45, 2.5), 20, 0),
    'kingnear': (TERRACE, (-20, 87, 7), 6, 0), 'mootz': (TERRACE, (34.5, 54.5, 4), 9, 0), 'greens': (TERRACE, (60, 40.5, 5), 10, 0), 'ymca': (TERRACE, (-50, 118, 11), 14, 0),
    'train': (TERRACE, (-31, 41, 9), 16, 0), 'lincoln': ((-13.5, 60, 4.5), (-7, 47, 2.6), 24, 0), 'stroll': (TERRACE, (45.5, 47.8, 5.), 27, 0), 'deck': (TERRACE, (72, 52, 27), 26, 0), 'left': (TERRACE, (-45, 60, 20), 30, 0), 'library': (TERRACE, (26, 16, 11), 44, 0), 'down': ((10, 60, 230), (10, 60.01, 0), 52, 0)}


def outline(name):
    """An anticlockwise outline from the map."""
    return ccw([tuple(p) for p in BY[NAMED[name]]['pts']])


def front(name, facing, pts=None):
    """The longest wall of a building that faces this way: a Frame (u runs left to right as you face it) and its length."""
    p = pts or outline(name)
    n = math.hypot(*facing)
    W = [wall(p[i], p[(i + 1) % len(p)]) for i in range(len(p)) if math.dist(p[i], p[(i + 1) % len(p)]) > .05]
    return max((w for w in W if (w[0].n[0] * facing[0] + w[0].n[1] * facing[1]) / n > .95), key=lambda w: w[1])


def project(cam, point, ratio=16 / 9):
    """Where a point falls in the picture, 0 to 1 from the top left. None if it is behind us."""
    p, q, fov, shift = CAMS[cam] if isinstance(cam, str) else cam
    f = [q[i] - p[i] for i in range(3)]
    k = math.sqrt(sum(v * v for v in f))
    f = [v / k for v in f]
    h = math.hypot(f[0], f[1])
    r = (f[1] / h, -f[0] / h, 0)
    u = (r[1] * f[2], -r[0] * f[2], r[0] * f[1] - r[1] * f[0])
    v = [point[i] - p[i] for i in range(3)]
    d = [sum(a * b for a, b in zip(v, e)) for e in (r, u, f)]
    if d[2] <= .01:
        return None
    t = math.tan(math.radians(fov / 2))
    return .5 + d[0] / d[2] / t / 2, .5 - (d[1] / d[2] / t / 2 - shift) * ratio


def sun(when):
    """Bearing (clockwise from north) and height of the sun, in degrees."""
    t = dt.datetime.fromisoformat(when).astimezone(dt.timezone.utc)
    d = (t - dt.datetime(2000, 1, 1, 12, tzinfo=dt.timezone.utc)).total_seconds() / 86400
    g, q = math.radians(357.529 + .98560028 * d), 280.459 + .98564736 * d
    L, e = math.radians(q + 1.915 * math.sin(g) + .02 * math.sin(2 * g)), math.radians(23.439 - 4e-7 * d)
    ra, dec = math.atan2(math.cos(e) * math.sin(L), math.cos(L)), math.asin(math.sin(e) * math.sin(L))
    h, la = math.radians((18.697374558 + 24.06570982441908 * d) * 15 + LON) - ra, math.radians(LAT)
    alt = math.asin(math.sin(la) * math.sin(dec) + math.cos(la) * math.cos(dec) * math.cos(h))
    return math.degrees(math.atan2(-math.sin(h), math.tan(dec) * math.cos(la) - math.sin(la) * math.cos(h))) % 360, math.degrees(alt)


def grid(name, facing, u0, u1, z0, z1, out=.5, n=9, m=5):
    F, l = front(name, facing)
    return [F.at(u0 + (u1 - u0) * (i + .5) / n, z0 + (z1 - z0) * (j + .5) / m, out) for i in range(n) for j in range(m)]


# what the design promises can be seen from the terrace: name, what the eye should land on, points to try
MUST_SEE = [
    ('1274, Library Street side', 'corner/1274', grid('1274', LIBRARY_ST, .5, 20.5, 1, 26)),
    ('1260', 'corner/1260', grid('1260', LIBRARY_ST, .5, 13, 1, 14.8)),
    ('1250', 'corner/1250', grid('1250', LIBRARY_ST, .5, 15.5, 5, 24)),
    ("Vicente's", 'corner/vicente', grid('1250', LIBRARY_ST, 1, 15, .8, 4.6)),
    ('Le Labo', 'shops/lelabo', grid('garage', LIBRARY_ST, 2.5, 13.5, .8, 4.6)),
    ('Mootz', 'shops/mootz', grid('garage', LIBRARY_ST, 15, 28.6, .8, 5.6)),
    ('7 Greens', 'shops/greens', grid('garage', LIBRARY_ST, 48.5, 55.5, .8, 4.6)),
    ("the garage's front", 'garage/', grid('garage', LIBRARY_ST, 1, 55, 6, 32)),
    ("the garage's glass stair", 'garage/', grid('garage', LIBRARY_ST, 60.5, 66, 2, 30)),
    ('YMCA glass end', 'around/ymca', grid('ymca', LIBRARY_ST, 1, 24, 2, 20)),
    ('Lincoln', 'lawn/Lincoln', [(-7, 47, z) for z in (1., 1.8, 2.8, 3.4, 4.)]),
    ('the copper roof', 'library/roof', [(3, 24, 12.2), (3, 29, 13.2), (3, 34, 13.), (8, 24, 14.2), (8, 39, 11.8), (13, 19, 13.9), (18, 34, 12.4), (23, 29, 13.3), (28, 29, 12.1), (33, 24, 13.), (38, 24, 11.8), (38, 14, 14.1), (43, 19, 12.7)]),
    ("the library's flat roof", 'library/', [(20 + 4 * i, 20 - 2 * i, 12.6) for i in range(5)]),
    ('the train', 'mover/train', [(x, y, z) for x, y in ((-27.5, 34.3), (-29.6, 37.9), (-34.4, 46.2), (-36.6, 50.)) for z in (9.2, 10.8)]),
    ('the track', 'mover/', [(-43.5, 62.1, 8.2), (-47.2, 68.6, 8.2), (-52.9, 79., 8.2), (-59.2, 91.3, 8.2), (-66.4, 107.4, 8.2), (-72.4, 122.5, 8.2), (-80.9, 145.5, 8.2), (-91.1, 173.9, 8.2)])]
