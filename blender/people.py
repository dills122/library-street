"""People and dogs, made of a few soft shapes each."""
import math

from kit import stand

SKIN = ['#c08a68', '#6b4530', '#e0b394', '#8a5a3e', '#4a2f22', '#d29a76']
HAIR = ['#2b1c14', '#15100d', '#5a3a22', '#8a6a3e', '#3a3532', '#1c1412']


def person(M, x, y, d, top='#7b2f24', legs='#23262e', skin='#c08a68', hair='#2b1c14', walk=0, sit=0, long=0, short=0, dress=0, coat=0, bag=None, pack=None, hat=None, k=1., z=.0, lean=0., seat=.47, hold=0, m='cloth', scarf=None):
    F = stand(x, y, d, z); P = lambda u, h, w: F.at(u * k, h * k, w * k); T = lambda a, b, r, q, c, s=8: M.tube(m, P(*a), P(*b), r * k, q * k, c, s); st = .27 * walk; B = lambda a, r, c: M.ball(m, P(*a), tuple(v * k for v in r), c, 10, 7)
    arm = skin if short else top
    if sit:
        s0 = seat
        for s in (-1, 1):
            T((s * .09, s0 + .06, 0), (s * .11, s0 + .05, .43), .085, .07, legs); T((s * .11, s0 + .05, .43), (s * .11, .07, .46), .062, .05, legs); B((s * .11, .05, .52), (.05, .05, .05), '#1c1713')
            T((s * .2, s0 + .53, .04 + lean), (s * .25, s0 + .28, .14 + lean), .06, .05, top); T((s * .25, s0 + .28, .14 + lean), (s * .13, s0 + .33, .4), .046, .038, arm); B((s * .12, s0 + .33, .43), (.045, .045, .045), skin)
        T((0, s0, -.02), (0, s0 + .54, .04 + lean), .165, .185, top, 10); B((0, s0 + .54, .04 + lean), (.19, .19, .09), top); h, w = s0 + .79, .06 + lean * 1.3
    else:
        for s in (-1, 1):
            q = st * s; T((s * .085, .9, 0), (s * .095, .47, q * .75 + .02), .09, .068, legs); T((s * .095, .47, q * .75 + .02), (s * .095, .09, q * (1.05 if s > 0 else 1.15)), .06, .046, legs); T((s * .095, .05, q - .05), (s * .095, .04, q + .17), .05, .04, '#1c1713')
            e = (s * .2, 1.18, .28) if hold and s > 0 else (s * .25, .9, -st * s * .8 + .07); el = (s * .262, 1.14, -st * s * .4 - .02)
            T((s * .2, 1.42, .02 + lean), el, .06, .05, top); T(el, e, .046, .038, arm); B(e, (.045, .045, .05), skin)
        T((0, .86, 0), (0, 1.42, .02 + lean), .15, .19, top, 10); B((0, 1.42, .02 + lean), (.195, .14, .08), top)
        if coat or dress:
            T((0, .5, 0), (0, 1., 0), .23, .165, top, 10)
        if bag:
            M.box(m, F, .27 * k, .4 * k, .62 * k, .95 * k, -.14 * k, .16 * k, bag)
        if pack:
            M.box(m, F, -.15 * k, .15 * k, 1. * k, 1.42 * k, -.32 * k, -.13 * k, pack)
        h, w = 1.66, .03 + lean * 1.2
    T((0, h - .2, w - .03), (0, h - .07, w), .05, .05, skin); B((0, h, w), (.09, .102, .118), skin); B((0, h + .035, w - .028), (.1, .107, .108), hair)
    if long:
        B((0, h - .1, w - .075), (.095, .06, .15), hair)
    if hat:
        B((0, h + .07, w - .01), (.11, .114, .09), hat)
    if scarf:
        B((0, h - .17, w - .01), (.125, .125, .06), scarf)


def dog(M, x, y, d, c, k=1.):
    F = stand(x, y, d); P = lambda u, h, w: F.at(u * k, h * k, w * k); T = lambda a, b, r, q, s=7: M.tube('cloth', P(*a), P(*b), r * k, q * k, c, s)
    T((0, .42, -.26), (0, .45, .24), .11, .13, 9); T((0, .5, .22), (0, .66, .34), .075, .07); M.ball('cloth', P(0, .7, .4), (.09 * k,) * 3, c, 8, 6); T((0, .68, .44), (0, .66, .56), .045, .03); T((0, .47, -.26), (0, .66, -.42), .025, .012)
    for u in (-.07, .07):
        for w in (-.24, .2):
            T((u, .4, w), (u, 0, w + .03), .04, .028, 5)
