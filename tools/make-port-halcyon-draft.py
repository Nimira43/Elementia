# A rough first draft of Port Halcyon, so towns can be tested. Nick will
# redesign it in the map editor; once he has, don't run this again (it would
# overwrite his version).
#   python3 tools/make-port-halcyon-draft.py src/data/maps/port-halcyon.json
import json, sys

W, H = 44, 30
g = [['.' for _ in range(W)] for _ in range(H)]
roof = [[' ' for _ in range(W)] for _ in range(H)]

def fill(x0, y0, x1, y1, ch, layer=g):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            layer[y][x] = ch

def building(x0, y0, x1, y1, door_x, roof_ch, windows=()):
    """Walls round the edge, wooden floor inside, a door in the front (bottom)
    wall, and a roof over everything but the front wall."""
    fill(x0, y0, x1, y1, 'H')
    fill(x0 + 1, y0 + 1, x1 - 1, y1 - 1, '_')
    for wx in windows:
        g[y1][wx] = 'w'
    g[y1][door_x] = 'D'
    fill(x0, y0, x1, y1 - 1, roof_ch, roof)

# Sea along the bottom, a cobbled quay above it, jetties out into the water
fill(0, 25, W - 1, H - 1, '~')
fill(1, 22, W - 2, 24, 'c')
for jx in (8, 18, 31):
    fill(jx, 25, jx + 1, 28, 'j')

# Town wall round the land side, with the west gate on the main road
fill(0, 0, W - 1, 0, '#')
fill(0, 0, 0, 24, '#')
fill(W - 1, 0, W - 1, 24, '#')

# Streets: the gravel road in from the west gate, a cobbled street down to the quay
fill(0, 12, W - 2, 13, ':')
fill(20, 1, 21, 21, 'c')

# Reuel's forge, the inn, and some houses
building(3, 3, 12, 9, 8, 'R', windows=(5, 11))      # the forge
building(24, 3, 33, 9, 28, 't', windows=(26, 31))   # the inn
building(3, 15, 9, 20, 6, 't', windows=(4, 8))
building(25, 15, 31, 20, 28, 'R', windows=(26, 30))
building(34, 15, 40, 20, 37, 'R', windows=(35, 39))
# Paths from doors to the streets
fill(8, 10, 8, 11, '=')
fill(28, 10, 28, 11, '=')
fill(6, 21, 6, 21, '=')
fill(28, 21, 28, 21, '=')
fill(37, 21, 37, 21, '=')

# Market square: stalls round a well
fill(12, 15, 18, 20, 'c')
for x in (12, 14, 16, 18):
    g[15][x] = 'm'
g[18][15] = 'o'

# A fenced garden behind the inn, and a few trees
fill(35, 2, 41, 8, '.')
fill(35, 2, 41, 2, 'f'); fill(35, 8, 41, 8, 'f')
fill(35, 2, 35, 8, 'f'); fill(41, 2, 41, 8, 'f')
g[8][38] = '.'
for (tx, ty) in [(15, 4), (17, 7), (38, 5), (14, 9), (2, 21), (41, 21), (23, 18)]:
    g[ty][tx] = 'T'
for (bx, by) in [(36, 4), (40, 6), (16, 3), (11, 18), (33, 13 - 2)]:
    g[by][bx] = 'b'

data = {
    'id': 'port-halcyon',
    'name': 'Port Halcyon',
    'kind': 'town',
    'width': W,
    'height': H,
    'rows': [''.join(r) for r in g],
    'roofRows': [''.join(r) for r in roof],
    'spawn': {'x': 2, 'y': 12},
    'entrances': [{'id': 'gate', 'x': 2, 'y': 12}],
    'exits': [{'x': 0, 'y': 12, 'w': 1, 'h': 2, 'to': {'map': 'halcyon-road', 'town': 'port-halcyon'}}],
    'npcs': [
        {'id': 'gate-guard', 'name': 'Gate guard', 'sprite': 'townsman', 'x': 3, 'y': 11,
         'lines': [{'speaker': 'Gate guard', 'text': 'West road’s been bad lately. Keep your eyes on the bushes.'}]},
        {'id': 'fishwife', 'name': 'Fishwife', 'sprite': 'townswoman', 'x': 13, 'y': 23,
         'lines': [{'speaker': 'Fishwife', 'text': 'Herring! Fresh this morning. Well, this morning’s morning.'}]},
        {'id': 'stallholder', 'name': 'Stallholder', 'sprite': 'townsman', 'x': 17, 'y': 16,
         'lines': [{'speaker': 'Stallholder', 'text': 'Nothing for sale yet, love. Come back when there’s a shop to be had.'}]},
    ],
    'pickups': [],
    'encounters': [],
}
json.dump(data, open(sys.argv[1], 'w'), indent=2, ensure_ascii=False)
print('\n'.join(data['rows']))
print()
print('\n'.join(data['roofRows']))
