"""Where the evergreen garlands hang in December. The page draws them itself, so they can go up, light up and come down."""
import math

import street
from place import LIBRARY_ST, front

# which front, from and to along it, how high, how far out, how wide one swag is, how much it sags
FRONTS = [('1274', LIBRARY_ST, 1.1, -.1, 5.42, .19, 3.4, .5), ('1260', LIBRARY_ST, .1, -.1, 4.06, .24, 3.2, .42), ('1250', LIBRARY_ST, .1, -.1, 5.38, .38, 3.2, .42),
          ('garage', LIBRARY_ST, .2, 14.4, 5.08, .74, 3.5, .32), ('garage', LIBRARY_ST, 29.2, 38., 5.08, .74, 2.9, .3), ('garage', LIBRARY_ST, 38.1, 55.9, 5.08, .74, 3.3, .32)]        # over the garage's shops, on the edge of the ledge, clear of their signs


def swag(F, u0, u1, z, w, drop, n=8):
    return [tuple(round(v, 3) for v in F.at(u0 + (u1 - u0) * i / n, z - drop * (1 - (2 * i / n - 1) ** 2), w)) for i in range(n + 1)]


def wrap(x, y, z0=1.25, z1=3.9, turns=5, r=.13, n=40):
    return [(round(x + math.cos(2 * math.pi * turns * i / n) * r, 3), round(y + math.sin(2 * math.pi * turns * i / n) * r, 3), round(z0 + (z1 - z0) * i / n, 3)) for i in range(n + 1)]


def places():
    """Every garland, in the order they are hung: points along it, when it goes up (0 first, 1 last), and whether it is a swag or wound round a lamp."""
    out = []
    for name, way, a, b, z, w, wide, drop in FRONTS:
        F, l = front(name, way); b = l + b if b < 0 else b; n = round((b - a) / wide)
        out += [('swag', swag(F, a + (b - a) * i / n, a + (b - a) * (i + 1) / n, z, w, drop)) for i in range(n)]
    out += [('wrap', wrap(*street.lib(*at))) for at in street.TALL[0] + street.TALL[1][:1]]          # the others stand behind the library, where nobody would see them
    return [dict(kind=k, points=p, stage=round(i / len(out), 3)) for i, (k, p) in enumerate(out)]
