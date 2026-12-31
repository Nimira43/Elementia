"""Builds src/data/maps/aethelgard.json, the big world map of Aethelgard.

It follows the painted Kaldor atlas roughly, not exactly:
  * the coastline, lakes and forests come from tools/aethelgard-source.png,
    masks traced from the atlas image (red = land, green = forest,
    blue = pine forest), one pixel per atlas pixel from atlas (40, 30);
  * mountain ranges, rivers, the Murkfens and Malakor are drawn here from
    lists of atlas points, so they are easy to move;
  * towns sit at their atlas positions and roads are routed between them
    across the terrain (they prefer flat ground and avoid mountains).

Run:  python3 tools/make-aethelgard.py
Needs numpy, scipy, scikit-image and Pillow. Re-running rebuilds the whole
map, so any hand edits made in the editor to aethelgard.json are lost.
"""

import json
import os
import heapq

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.graph import route_through_array

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'src', 'data', 'maps', 'aethelgard.json')

S = 1.5  # tiles per atlas pixel
AX0, AY0 = 40, 30  # atlas pixel at the map's top-left corner
SEED = 7

src = np.asarray(Image.open(os.path.join(HERE, 'aethelgard-source.png')).convert('RGB'))
SH, SW = src.shape[:2]
W, H = int(SW * S), int(SH * S)
rng = np.random.default_rng(SEED)

ty, tx = np.mgrid[0:H, 0:W].astype(np.float32)
AX = tx / S + AX0  # atlas coordinates of every tile
AY = ty / S + AY0


def tile(ax, ay):
    return int(round((ax - AX0) * S)), int(round((ay - AY0) * S))


def noise(scale, octaves=4, seed=0):
    """Smooth value noise in 0..1, features roughly `scale` tiles across."""
    r = np.random.default_rng(SEED * 100 + seed)
    out = np.zeros((H, W), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        s = max(2.0, scale / (2**o))
        gh, gw = int(H / s) + 3, int(W / s) + 3
        grid = r.random((gh, gw)).astype(np.float32)
        out += amp * nd.map_coordinates(grid, [ty / s, tx / s], order=3, mode='nearest')
        total += amp
        amp *= 0.5
    out /= total
    lo, hi = np.percentile(out, 1), np.percentile(out, 99)
    return np.clip((out - lo) / (hi - lo), 0, 1)


def sample(mask, warp=2.2, seed=1):
    """A source mask at tile size, with a wobble so edges look natural."""
    wx = (noise(40, 3, seed) - 0.5) * 2 * warp
    wy = (noise(40, 3, seed + 1) - 0.5) * 2 * warp
    f = nd.gaussian_filter(mask.astype(np.float32), 0.8)
    return nd.map_coordinates(f, [ty / S + wy, tx / S + wx], order=1, mode='constant') > 0.5


def seg_dist(points, width_noise=None):
    """Distance (in atlas pixels) from every tile to a polyline of atlas points."""
    d = np.full((H, W), 1e9, np.float32)
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        vx, vy = x2 - x1, y2 - y1
        L2 = vx * vx + vy * vy
        t = np.clip(((AX - x1) * vx + (AY - y1) * vy) / L2, 0, 1)
        px, py = x1 + t * vx, y1 + t * vy
        d = np.minimum(d, np.hypot(AX - px, AY - py))
    return d


# --------------------------------------------------------------- the ground
T = np.full((H, W), '~', dtype='<U1')
land = sample(src[..., 0] > 127, 2.4, 1)
land &= AY < 684  # past here the atlas shows only drifting ice
T[land] = '.'

# Inland water that doesn't reach the edge is a lake
lab, n = nd.label(~land)
edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
for i in range(1, n + 1):
    if i not in edge:
        T[lab == i] = 'L'

fine = noise(6, 3, 10)
mid = noise(18, 4, 11)
big = noise(60, 4, 12)

# The frozen north: snow, then a band of grey tundra
snowline = 150 + (big - 0.5) * 30
T[land & (AY < snowline)] = 'W'
tundra = land & (AY >= snowline) & (AY < snowline + 35) & (AX > 400)
T[tundra & (mid > 0.35)] = 'G'
# The Rime Glaciers spill south between the peaks
rime = seg_dist([(330, 85), (345, 110), (352, 135)]) < 12 + (mid - 0.5) * 10
T[land & rime] = 'I'

# --------------------------------------------------------------- forests
forest = sample(src[..., 1] > 127, 2.0, 3)
pinezone = sample(src[..., 2] > 127, 2.0, 3) | (AY < 205)
green = land & (T != 'L') & (T != 'I')
# Dense woods with winding clearings, so they can be explored
inwood = forest & green & (fine > 0.33)
T[inwood & pinezone] = 'Y'
T[inwood & ~pinezone] = 'T'
# Small copses and lone trees out in the open
copse = green & ~forest & (mid > 0.78) & (fine > 0.45)
T[copse & (AY < 230)] = 'Y'
T[copse & (AY >= 230)] = 'T'

# --------------------------------------------------------------- mountains
RANGES = [
    # (name, atlas points, half width in atlas px, kind)
    ('Nordhrim', [(115, 138), (170, 122), (230, 114), (290, 120), (350, 136), (420, 150), (470, 142)], 13, 'snow'),
    ('Spires', [(285, 140), (305, 172), (325, 205), (340, 240), (350, 275), (352, 305), (344, 326)], 16, 'high'),
    ('Spires west', [(238, 192), (268, 178), (300, 176)], 9, 'high'),
    ('Ironbold', [(100, 312), (120, 345), (138, 380), (150, 415), (162, 448), (188, 480), (218, 500), (255, 506)], 15, 'rock'),
    ('Ironbold north', [(162, 250), (186, 280), (204, 308), (214, 330)], 8, 'rock'),
    ('Malakor ridge west', [(212, 545), (258, 538), (305, 546), (342, 556)], 13, 'crag'),
    ('Malakor ridge east', [(366, 563), (400, 566), (440, 570), (482, 577), (515, 588)], 13, 'crag'),
    ('Malakor crags west', [(245, 590), (295, 600), (338, 612)], 11, 'crag'),
    ('Malakor crags east', [(432, 600), (470, 616), (505, 628)], 11, 'crag'),
]
mount_noise = noise(10, 3, 20)
peak_noise = noise(4, 2, 21)
range_noise = noise(45, 3, 22)
for name, pts, w, kind in RANGES:
    # Wider and narrower along its length, and tapering at both ends
    ends = np.minimum(np.hypot(AX - pts[0][0], AY - pts[0][1]), np.hypot(AX - pts[-1][0], AY - pts[-1][1]))
    taper = np.clip(0.35 + ends / (2.5 * w), 0, 1)
    d = seg_dist(pts) / (w * taper * (0.55 + 0.9 * range_noise) * (0.8 + 0.4 * mount_noise))
    core = land & (d < 0.62)
    flank = land & (d >= 0.62) & (d < 1.0)
    foot = land & (d >= 1.0) & (d < 1.45) & (T != 'L')
    if kind == 'crag':
        T[core] = 'K'
        T[flank & (peak_noise > 0.4)] = 'K'
        T[flank & (peak_noise <= 0.4)] = 'z'
        T[foot & (T != 'Y') & (T != 'T')] = 'z'
        continue
    snowy = (kind == 'snow') | ((kind == 'high') & (AY < 265))
    peak = np.where(snowy, 'A', 'M')
    T[core] = peak[core]
    T[flank & (peak_noise > 0.45)] = peak[flank & (peak_noise > 0.45)]
    T[flank & (peak_noise <= 0.45) & (peak_noise > 0.3)] = '^'
    T[flank & (peak_noise <= 0.3)] = 'v'
    T[foot & ((T == '.') | (T == 'G'))] = 'v'

# --------------------------------------------------------------- the Murkfens
fen = (((AX - 262) / 46) ** 2 + ((AY - 412) / 32) ** 2) < 0.75 + (mid - 0.5) * 0.7
fen &= land & np.isin(T, ['.', 'T', 'Y', 'v'])
T[fen] = 'q'
T[fen & (fine > 0.74)] = 'L'
T[fen & (fine < 0.12)] = 'y'
T[fen & (fine >= 0.12) & (fine < 0.2)] = 'T'

# --------------------------------------------------------------- Malakor
ridge_pts = [(190, 548), (258, 536), (342, 554), (440, 568), (515, 586), (560, 600)]
ridge_y = np.interp(AX, [p[0] for p in ridge_pts], [p[1] for p in ridge_pts])
malakor = land & (AY > ridge_y + 4) & (AX > 185) & (AX < 560)
ash_ok = malakor & ~np.isin(T, ['K', 'L'])
T[ash_ok] = 'z'
T[ash_ok & (fine < 0.1)] = 'y'
# The caldera of Yssalis Vard's spire: a ring of crags around a lava lake
CALDERA = (409, 622)
cd = np.hypot(AX - CALDERA[0], AY - CALDERA[1])
T[malakor & (cd < 17) & (cd > 11.5)] = 'K'
T[malakor & (cd <= 11.5) & (cd > 6)] = 'z'
T[malakor & (cd <= 6) & (fine > 0.35)] = 'V'
# Vents and lava pools scattered over the ash plains
T[ash_ok & (mid > 0.82) & (fine > 0.62)] = 'V'

# --------------------------------------------------------------- rivers
RIVERS = [
    [(281, 324), (300, 340), (330, 356), (360, 372), (385, 396), (402, 418), (424, 431), (452, 436), (482, 432), (515, 428)],
    [(300, 432), (325, 442), (352, 452), (386, 455), (412, 448), (430, 436)],
    [(418, 212), (448, 222), (478, 230), (518, 232)],
    [(345, 300), (325, 312), (300, 318), (284, 320)],
]
wob = noise(12, 3, 30)
for pts in RIVERS:
    d = seg_dist(pts)
    # wobble the course a little and keep it about two tiles wide
    width = 0.75 + (wob - 0.5) * 0.4
    river = (d < width + (fine - 0.5) * 0.3) & land
    T[river & ~np.isin(T, ['A', 'M', 'K'])] = 'L'

# --------------------------------------------------------------- beaches
sea = T == '~'
near_sea = nd.binary_dilation(sea, iterations=2) & ~sea
T[near_sea & (T == '.') & (mid > 0.45)] = 's'
T[near_sea & (T == 'z')] = 'z'

# --------------------------------------------------------------- scatter
open_grass = T == '.'
T[open_grass & (rng.random((H, W)) < 0.012)] = 'b'
T[open_grass & (rng.random((H, W)) < 0.008)] = 'T'
hills = T == 'v'
T[hills & (rng.random((H, W)) < 0.04)] = '^'
snow = T == 'W'
T[snow & (rng.random((H, W)) < 0.02)] = 'Y'
T[snow & (rng.random((H, W)) < 0.01)] = '^'
tund = T == 'G'
T[tund & (rng.random((H, W)) < 0.02)] = '^'

# Pines in the snow carry snow on their branches
T[(T == 'Y') & (AY < snowline + 3)] = 'U'

# --------------------------------------------------------------- towns
TOWNS = [
    # id, name, icon, atlas x, y, ground under it, which side the road leaves
    ('port-halcyon', 'Port Halcyon', 'port', 566, 467, 'west'),
    ('saltcombe', 'Saltcombe', 'village', 486, 456, 'south'),
    ('aurelhold', 'Aurelhold', 'castle', 415, 437, 'south'),
    ('ashford', 'Ashford', 'town', 386, 462, 'south'),
    ('brackenford', 'Brackenford', 'village', 404, 499, 'south'),
    ('threndall', 'Threndall', 'darktown', 470, 545, 'south'),
    ('marchwatch', 'Marchwatch', 'keep', 290, 515, 'south'),
    ('cinder-gate', 'The Cinder Gate', 'darkgate', 354, 556, 'south'),
    ('caldera-spire', 'The Caldera Spire', 'spire', 409, 621, 'south'),
    ('highwater', 'Highwater Rest', 'keep', 296, 340, 'south'),
    ('thornbury', 'Thornbury', 'town', 450, 298, 'south'),
    ('elen-coran', 'Elen-Coran', 'elven', 504, 280, 'south'),
    ('silverveil', 'Silverveil', 'elven', 549, 396, 'south'),
    ('northmere', 'Northmere', 'port', 502, 193, 'south'),
    ('durnholt', 'Durnholt', 'gate', 176, 470, 'south'),
]
WALKABLE_GROUND = {'.', 's', 'v', 'W', 'G', 'z', 'q', 'b'}
SOLID = {'~', 'L', 'T', 'Y', 'M', 'A', '^', 'K', 'y', 'V'}


def ground_for(x, y):
    if malakor[y, x]:
        return 'z'
    if AY[y, x] < snowline[y, x]:
        return 'W'
    return '.'


def settle(ax, ay):
    """The nearest spot to an atlas position with dry land all round."""
    x0, y0 = tile(ax, ay)
    dry = land & (T != 'L')
    best = None
    for r in range(0, 30):
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                if max(abs(dx), abs(dy)) != r:
                    continue
                x, y = x0 + dx, y0 + dy
                if dry[y - 2:y + 4, x - 2:x + 4].all():
                    return x, y
    return x0, y0


towns = []
for tid, name, icon, ax, ay, side in TOWNS:
    x, y = settle(ax, ay)
    g = ground_for(x, y)
    T[y - 1:y + 3, x - 1:x + 3] = g  # clear a ring round the 2 × 2 icon
    exit_at = {'west': (x - 1, y + 1), 'south': (x, y + 2)}[side]
    towns.append({'id': tid, 'name': name, 'icon': icon, 'x': x, 'y': y, 'exitAt': {'x': exit_at[0], 'y': exit_at[1]}})
by_id = {t['id']: t for t in towns}
by_id['port-halcyon'].update(map='port-halcyon', entry='gate')

# --------------------------------------------------------------- roads
COST = {
    '.': 1, 's': 1.3, 'b': 1.5, 'v': 3, 'W': 2, 'G': 1.5, 'z': 1.5, 'q': 6,
    'T': 5, 'Y': 5, 'U': 5, 'y': 5, '^': 12, 'M': 45, 'A': 60, 'K': 45, 'I': 20,
    'L': 9, 'V': 200, '~': np.inf, '=': 0.35, ':': 0.3, 'B': 0.35,
}
icon_cells = set()
for t in towns:
    for dy in (0, 1):
        for dx in (0, 1):
            icon_cells.add((t['x'] + dx, t['y'] + dy))

ROADS = [
    # from, to, surface (':' gravel highway, '=' dirt path)
    ('port-halcyon', 'saltcombe', ':'),
    ('saltcombe', 'aurelhold', ':'),
    ('aurelhold', 'ashford', ':'),
    ('ashford', 'brackenford', ':'),
    ('brackenford', 'marchwatch', '='),
    ('marchwatch', 'cinder-gate', '='),
    ('cinder-gate', 'caldera-spire', '='),
    ('brackenford', 'threndall', '='),
    ('saltcombe', 'threndall', '='),
    ('aurelhold', 'thornbury', ':'),
    ('thornbury', 'elen-coran', ':'),
    ('elen-coran', 'northmere', '='),
    ('elen-coran', 'silverveil', '='),
    ('silverveil', 'port-halcyon', '='),
    ('aurelhold', 'highwater', '='),
    ('ashford', 'durnholt', '='),
    ('highwater', 'durnholt', '='),
]
paths = {}
road_noise = noise(30, 3, 40)
for a, b, surf in ROADS:
    # A little noise in the cost makes roads wander instead of running dead straight
    cost = np.vectorize(lambda c: COST.get(c, 2.0), otypes=[np.float32])(T) * (0.4 + 2.2 * road_noise)
    for (x, y) in icon_cells:
        cost[y, x] = np.inf
    ta, tb = by_id[a]['exitAt'], by_id[b]['exitAt']
    cost[ta['y'], ta['x']] = 1
    cost[tb['y'], tb['x']] = 1
    diag, _ = route_through_array(cost, (ta['y'], ta['x']), (tb['y'], tb['x']), fully_connected=True, geometric=True)
    # Diagonal steps become two straight ones, so the road can be walked
    path = [diag[0]]
    for (y, x) in diag[1:]:
        py, px_ = path[-1]
        if y != py and x != px_:
            a1, a2 = (py, x), (y, px_)
            path.append(a1 if cost[a1] <= cost[a2] else a2)
        path.append((y, x))
    # On diagonal stretches fill in both corners, so the road reads as a
    # smooth band instead of a thin staircase
    wide = list(path)
    for (y1, x1), (y2, x2), (y3, x3) in zip(path, path[1:], path[2:]):
        if y1 != y3 and x1 != x3:
            corner = (y1 + y3 - y2, x1 + x3 - x2)
            if T[corner] not in ('~', 'L') and corner[::-1] not in icon_cells:
                wide.append(corner)
    paths[(a, b)] = path
    for (y, x) in wide:
        c = T[y, x]
        if c in ('L', '~'):
            T[y, x] = 'B'  # a bridge or ford
        elif c in ('M', 'A', 'K', '^', 'I', 'V'):
            T[y, x] = surf  # a pass cut through the rock
        elif c not in (':', 'B'):
            T[y, x] = 'z' if (malakor[y, x] and surf == '=') else surf
        # keep a little room on either side through thick woods and peaks
# Malakor's roads are ash tracks: mark them as dirt so they read as roads
for (a, b) in [('cinder-gate', 'caldera-spire')]:
    for (y, x) in paths[(a, b)]:
        if T[y, x] == 'z':
            T[y, x] = '='

# --------------------------------------------------------------- regions
REGIONS = [
    # id, name, danger (1 = gentle .. 8 = deadly)
    ('halcyon-coast', 'The Halcyon Coast', 1),
    ('valoria', 'Valoria', 2),
    ('hallowmead', 'The Hallowmead', 2),
    ('elenaria', 'Elenaria', 2),
    ('sylvanwood', 'The Sylvanwood', 3),
    ('whispering-pines', 'The Whispering Pines', 3),
    ('southern-march', 'The Southern March', 3),
    ('westmere', 'Westmere', 3),
    ('murkfens', 'The Murkfens', 4),
    ('threndall-plain', 'The Threndall Plain', 4),
    ('ironbold', 'The Ironbold Mountains', 4),
    ('grey-tundra', 'The Grey Tundra', 4),
    ('spires', 'The Cloudpiercing Spires', 5),
    ('nordhrim', 'Nordhrim', 6),
    ('malakor', 'Malakor', 7),
]
RIDX = {r[0]: i for i, r in enumerate(REGIONS)}
CELL = 8
gh, gw = (H + CELL - 1) // CELL, (W + CELL - 1) // CELL
spires_d = seg_dist(RANGES[1][1])
iron_d = np.minimum(seg_dist(RANGES[3][1]), seg_dist(RANGES[4][1]))


def region_of(x, y):
    ax, ay = AX[y, x], AY[y, x]
    if malakor[y, x] or T[y, x] == 'K':
        return 'malakor'
    if ay < snowline[y, x] - 5:
        return 'nordhrim'
    if spires_d[y, x] < 22 and ay < 335:
        return 'spires'
    if iron_d[y, x] < 20:
        return 'ironbold'
    if ay < snowline[y, x] + 40 and ax > 400:
        return 'grey-tundra'
    if (((ax - 262) / 52) ** 2 + ((ay - 412) / 38) ** 2) < 1:
        return 'murkfens'
    if ax < 300 and ay < 315:
        return 'whispering-pines'
    if ax < 175:
        return 'westmere'
    if 360 < ax < 500 and 195 < ay < 275:
        return 'sylvanwood'
    if ax > 475 and 255 < ay < 420:
        return 'elenaria'
    if ax > 520 and 415 <= ay < 520:
        return 'halcyon-coast'
    if ax > 415 and ay > 505:
        return 'threndall-plain'
    if ay > 480:
        return 'southern-march'
    if ax < 345 and 330 < ay < 400:
        return 'hallowmead'
    return 'valoria'


region_rows = []
for gy in range(gh):
    row = []
    for gx in range(gw):
        x, y = min(W - 1, gx * CELL + CELL // 2), min(H - 1, gy * CELL + CELL // 2)
        block = land[gy * CELL:(gy + 1) * CELL, gx * CELL:(gx + 1) * CELL]
        if not block.any():
            row.append('.')
            continue
        if not land[y, x]:
            ys, xs = np.nonzero(block)
            y, x = gy * CELL + ys[len(ys) // 2], gx * CELL + xs[len(xs) // 2]
        row.append(chr(ord('a') + RIDX[region_of(x, y)]))
    region_rows.append(''.join(row))

# --------------------------------------------------------------- the opening road
# The two scripted fights from the old west road now wait on the highway
# from Port Halcyon towards Saltcombe.
road = paths[('port-halcyon', 'saltcombe')]


def encounter_at(i, eid, enemies, intro):
    y, x = road[min(i, len(road) - 1)]
    return {
        'id': eid,
        'trigger': {'x': int(x) - 3, 'y': int(y) - 3, 'w': 7, 'h': 7},
        'centre': {'x': int(x), 'y': int(y)},
        'enemies': enemies,
        'intro': intro,
    }


encounters = [
    encounter_at(28, 'bandits', ['bandit', 'bandit', 'archer', 'wolf'], [
        {'speaker': 'Kelvin', 'text': 'Hold. Bushes don’t rustle like that on their own.'},
        {'text': 'Bandits step out onto the road, blades drawn.'},
    ]),
    encounter_at(80, 'wolves', ['wolf', 'wolf', 'wolf'], [
        {'speaker': 'Tves', 'text': 'Wolves. Three of them, and hungry.'},
    ]),
]

# Everywhere the party can walk to from Port Halcyon (islands need ships)
WALK_SOLID = np.isin(T, list(SOLID | {'U'}))
for (x, y) in icon_cells:
    WALK_SOLID[y, x] = True
reach_lab, _ = nd.label(~WALK_SOLID)
ph0 = by_id['port-halcyon']['exitAt']
reachable = reach_lab == reach_lab[ph0['y'], ph0['x']]

# Herbs: some along the first stretch of road, and many more out in the wilds
pickups = []
taken = set()


def add_herb(x, y):
    if (x, y) in taken or T[y, x] not in ('.', 'v', 'W', 'G', 's') or not reachable[y, x]:
        return False
    if (x, y) in icon_cells:
        return False
    taken.add((x, y))
    pickups.append({'id': f'herb-{len(pickups)}', 'kind': 'herb', 'x': int(x), 'y': int(y)})
    return True


for i in range(4, min(130, len(road)), 7):
    y, x = road[i]
    for _ in range(10):
        dx, dy = rng.integers(-6, 7), rng.integers(-6, 7)
        if abs(dx) + abs(dy) >= 3 and add_herb(x + dx, y + dy):
            break
wild = np.argwhere(np.isin(T, ['.', 'v', 'G']) & (fine > 0.4))
for k in rng.choice(len(wild), 400, replace=False):
    y, x = wild[k]
    add_herb(x, y)

# --------------------------------------------------------------- write it out
ph = by_id['port-halcyon']
out = {
    'id': 'aethelgard',
    'name': 'Aethelgard',
    'kind': 'world',
    'width': W,
    'height': H,
    'rows': [''.join(r) for r in T],
    'spawn': ph['exitAt'],
    'towns': towns,
    'npcs': [],
    'pickups': pickups,
    'encounters': encounters,
    'random': {
        'chance': 0.06,
        'minSteps': 10,
        'safe': ['road', 'gravel', 'cobble', 'sand', 'bridge'],
        'groups': [['bandit', 'bandit', 'archer', 'wolf'], ['wolf', 'wolf', 'wolf']],
    },
    'regions': [{'id': r[0], 'name': r[1], 'danger': r[2]} for r in REGIONS],
    'regionCell': CELL,
    'regionRows': region_rows,
    'exits': [],
}
with open(OUT, 'w') as f:
    json.dump(out, f, ensure_ascii=False, separators=(',', ':'))

counts = {c: int((T == c).sum()) for c in np.unique(T)}
print(f'{W} × {H} tiles, {len(towns)} towns, {len(pickups)} herbs')
print(counts)
print('road from Port Halcyon to Saltcombe:', len(road), 'tiles')
