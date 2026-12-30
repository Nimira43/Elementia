import json, sys

W, H = 24, 15
g = [['_' for _ in range(W)] for _ in range(H)]

def fill(x0, y0, x1, y1, ch):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = ch

# Walls round the outside; the bottom wall faces the street
fill(0, 0, W - 1, 0, 'H')
fill(0, 0, 0, 13, 'H')
fill(W - 1, 0, W - 1, 13, 'H')
fill(0, 13, W - 1, 13, 'H')
fill(0, 14, W - 1, 14, 'c')  # the street outside, seen below the front wall
for x in (5, 10, 17, 21):
    g[0][x] = 'w'
for x in (4, 12, 18):
    g[13][x] = 'w'
g[13][8] = 'D'  # the forge door

# The workshop: stone floor, the hearth, anvils, barrels and a workbench
fill(1, 1, 13, 12, 'p')
g[1][2] = g[1][3] = 'h'
g[4][3] = 'a'
g[4][7] = 'a'
g[1][10] = g[1][11] = 'x'
g[10][1] = g[11][1] = 'r'
g[11][12] = 'r'

# A wall between the workshop and the living quarters, open in the middle
fill(14, 1, 14, 12, 'H')
g[6][14] = g[7][14] = '_'

# The living quarters: the dinner table with benches, beds, a barrel
for x in (17, 18, 19):
    g[3][x] = 'n'
    g[4][x] = 'x'
    g[5][x] = 'n'
g[1][21] = g[1][22] = 'k'
g[10][21] = g[10][22] = 'k'
g[11][15] = 'r'

data = {
    'id': 'reuels-forge',
    'name': 'Reuel’s Forge',
    'kind': 'town',
    'width': W,
    'height': H,
    'rows': [''.join(r) for r in g],
    'spawn': {'x': 18, 'y': 6},
    'entrances': [{'id': 'door', 'x': 8, 'y': 12}],
    'exits': [{'x': 8, 'y': 13, 'w': 1, 'h': 1,
               'to': {'map': 'port-halcyon', 'at': 'forge'}}],
    'npcs': [
        {'id': 'reuel', 'name': 'Reuel', 'sprite': 'reuel', 'x': 20, 'y': 6,
         'lines': [
             {'speaker': 'Reuel', 'text': 'Go on, love. Kelvin knows the road, and the Port will hear my story.'},
         ]},
    ],
    'pickups': [],
    'encounters': [],
}
json.dump(data, open(sys.argv[1], 'w'), indent=2, ensure_ascii=False)
print('\n'.join(data['rows']))
