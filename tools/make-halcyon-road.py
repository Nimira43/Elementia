# Generates the first world map (the west road). Once you've edited
# halcyon-road.json in the map editor, don't run this again: it would
# overwrite your changes.
import json, math, random, sys
from collections import deque

# The west road out of Port Halcyon, as an overworld: 120 x 64 tiles
W, H = 120, 64
r = random.Random(2412)

def noise_grid(scale, seed):
    rr = random.Random(seed)
    gw, gh = W // scale + 2, H // scale + 2
    pts = [[rr.random() for _ in range(gw)] for _ in range(gh)]
    def f(x, y):
        fx, fy = x / scale, y / scale
        x0, y0 = int(fx), int(fy)
        tx, ty = fx - x0, fy - y0
        tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
        a = pts[y0][x0] * (1 - tx) + pts[y0][x0 + 1] * tx
        b = pts[y0 + 1][x0] * (1 - tx) + pts[y0 + 1][x0 + 1] * tx
        return a * (1 - ty) + b * ty
    return f

forest = noise_grid(9, 11)
forest2 = noise_grid(4, 12)
stones = noise_grid(7, 13)

g = [['.' for _ in range(W)] for _ in range(H)]

def road_row(x):
    return 30 + round(math.sin(x / 13.0) * 3)

# Coast along the bottom: sand, then sea
shore = [55 + round(math.sin(x / 9.0) * 2 + math.sin(x / 3.7) * 0.8) for x in range(W)]
for x in range(W):
    for y in range(H):
        if y > shore[x] + 1:
            g[y][x] = '~'
        elif y >= shore[x]:
            g[y][x] = 's'

# Port Halcyon sits on the coast at the east end of the road, shown as an
# icon. WALL is just the eastern limit for woods, lakes and the road.
WALL = 112
gate = road_row(WALL)
ICON = (112, gate - 1)  # top-left of the 2 x 2 icon

# Battle windows (18 x 9 around each centre) stay open ground
BATTLES = {'bandits': 80, 'wolves': 32}
def in_battle(x, y, pad=1):
    for cx in BATTLES.values():
        c = road_row(cx)
        if cx - 9 - pad <= x <= cx + 9 + pad and c - 4 - pad <= y <= c + 5 + pad:
            return True
    return False

# Lakes
LAKES = [(56, 16, 7, 4), (95, 44, 6, 3.5), (18, 45, 8, 4.5), (60, 44, 4, 2.5), (100, 12, 5, 3),
         (40, 41, 3, 2), (74, 9, 4, 2.5), (12, 20, 4, 3), (104, 23, 2.5, 2)]
for (lx, ly, rx, ry) in LAKES:
    for y in range(H):
        for x in range(WALL):
            d = ((x - lx) / rx) ** 2 + ((y - ly) / ry) ** 2
            d += (forest2(x, y) - 0.5) * 0.5
            if d <= 1 and g[y][x] == '.' and not in_battle(x, y):
                g[y][x] = 'L'
# Sandy edges round the lakes
for y in range(1, H - 1):
    for x in range(1, WALL):
        if g[y][x] == '.' and any(g[y + dy][x + dx] == 'L' for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
            if r.random() < 0.55:
                g[y][x] = 's'

# Woods, boulders, bushes
for y in range(H):
    for x in range(WALL):
        if g[y][x] != '.':
            continue
        c = road_row(x)
        near_road = c - 1 <= y <= c + 2
        if near_road:
            continue
        north = max(0.0, (14 - y) / 14)  # thicker woods to the north
        fv = forest(x, y) * 0.75 + forest2(x, y) * 0.25 + north * 0.15
        sv = stones(x, y)
        p = r.random()
        if in_battle(x, y):
            if p < 0.06: g[y][x] = 'T'
            elif p < 0.10: g[y][x] = '^'
            elif p < 0.19: g[y][x] = 'b'
        elif fv > 0.66:
            if p < 0.72: g[y][x] = 'T'
            elif p < 0.86: g[y][x] = 'b'
        elif fv > 0.52:
            if p < 0.32: g[y][x] = 'T'
            elif p < 0.40: g[y][x] = 'b'
        elif sv > 0.72:
            if p < 0.45: g[y][x] = '^'
            elif p < 0.55: g[y][x] = 'b'
        else:
            if p < 0.09: g[y][x] = 'T'
            elif p < 0.12: g[y][x] = '^'
            elif p < 0.18: g[y][x] = 'b'

# Open ground round the town icon
for y in range(gate - 4, gate + 5):
    for x in range(106, W):
        if g[y][x] not in '~s':
            g[y][x] = '.'

# The road, two tiles wide, drawn last so nothing sits on it
for x in range(0, WALL):
    c = road_row(x)
    for y in (c, c + 1):
        g[y][x] = '='
# A track down to the beach, and one up to the north lake
for y in range(road_row(66) + 2, shore[66]):
    g[y][66] = '='
for y in range(20, road_row(54)):
    g[y][54] = '='

SOLID = set('~L#T^')
spawn = {'x': 110, 'y': gate}

# Make sure everything walkable is reachable from the gate
def reachable():
    seen = {(spawn['x'], spawn['y'])}
    q = deque(seen)
    while q:
        x, y = q.popleft()
        for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H and (nx, ny) not in seen and g[ny][nx] not in SOLID:
                seen.add((nx, ny)); q.append((nx, ny))
    return seen
seen = reachable()
# Fill unreachable pockets with trees so the map has no dead islands
for y in range(H):
    for x in range(W):
        if g[y][x] not in SOLID and (x, y) not in seen:
            g[y][x] = 'T' if g[y][x] in '.b' else g[y][x]
seen = reachable()

# Healing herbs: tucked off the road, by lakes and woods
herbs = []
cands = [(x, y) for (x, y) in seen
         if g[y][x] == '.' and x < WALL and not in_battle(x, y, 0)
         and abs(y - road_row(x)) > 3]
r.shuffle(cands)
for (x, y) in cands:
    if len(herbs) >= 16:
        break
    if all(abs(x - hx) + abs(y - hy) > 12 for hx, hy in herbs):
        herbs.append((x, y))
herbs.sort()

rows = [''.join(row) for row in g]
def zone(cx):
    return {'x': cx + 5, 'y': 0, 'w': 1, 'h': H}

data = {
    'id': 'halcyon-road',
    'name': 'The west road, outside Port Halcyon',
    'width': W, 'height': H,
    'kind': 'world',
    'rows': rows,
    'spawn': spawn,
    'towns': [{'id': 'port-halcyon', 'name': 'Port Halcyon', 'icon': 'port',
               'x': ICON[0], 'y': ICON[1], 'map': 'port-halcyon',
               'exitAt': {'x': 110, 'y': gate}}],
    'npcs': [{'id': 'reuel', 'name': 'Reuel', 'sprite': 'reuel', 'x': 111, 'y': gate - 1,
              'lines': [{'speaker': 'Reuel', 'text': 'Go on, Eleanor. Kelvin knows the road to Durnholt better than anyone.'},
                        {'speaker': 'Reuel', 'text': 'The forge will be here when you come home.'}]}],
    'pickups': [{'id': f'herb-{i}', 'kind': 'herb', 'x': x, 'y': y} for i, (x, y) in enumerate(herbs)],
    # Random battles: switched off in development (see src/config.js)
    'random': {'chance': 0.06, 'minSteps': 10, 'safe': ['road', 'cobble', 'sand'],
               'groups': [['bandit', 'bandit', 'archer', 'wolf'], ['wolf', 'wolf', 'wolf']]},
    'encounters': [
        {'id': 'bandits', 'trigger': zone(80), 'centre': {'x': 80, 'y': road_row(80)},
         'enemies': ['bandit', 'bandit', 'archer', 'wolf'],
         'intro': [{'speaker': 'Kelvin', 'text': 'Hold. Bushes don\u2019t rustle like that on their own.'},
                   {'text': 'Bandits step out onto the road, blades drawn.'}]},
        {'id': 'wolves', 'trigger': zone(32), 'centre': {'x': 32, 'y': road_row(32)},
         'enemies': ['wolf', 'wolf', 'wolf'],
         'intro': [{'speaker': 'Tves', 'text': 'Wolves. Three of them, and hungry.'}]},
    ],
    'exits': [{'x': 0, 'y': 0, 'w': 1, 'h': H,
               'message': [{'text': 'The road runs on west towards Saltcombe.'},
                           {'text': 'That part of the journey hasn\u2019t been built yet.'}]}],
}
json.dump(data, open(sys.argv[1], 'w'), indent=2, ensure_ascii=False)
print('\n'.join(rows))
print(spawn, len(herbs), 'herbs')
