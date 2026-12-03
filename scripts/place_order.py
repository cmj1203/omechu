"""가게를 가까운 곳끼리 이어지게 줄 세워요. osm_to_places.py 와 sbiz_to_places.py 가 올리기 전에 써요.

DB는 올린 순서대로 가게를 디스크에 적어서, 가까운 가게를 이어서 올려야 반경 검색이 적은 페이지만 읽어요.
위도·경도를 2^20 칸(약 20~35m)으로 나눠 힐베르트 곡선 번호를 매기고, 번호가 같으면 가게 번호(osm_id)로 순서를 정해요.
"""

HILBERT_BITS = 20
CELLS = 1 << HILBERT_BITS


def hilbert_index(x, y):
    """CELLS × CELLS 격자의 (x, y) 칸이 힐베르트 곡선에서 몇 번째인지 돌려줘요."""
    d, s = 0, CELLS >> 1
    while s:
        rx = 1 if x & s else 0
        ry = 1 if y & s else 0
        d += s * s * ((3 * rx) ^ ry)
        if not ry:
            if rx:
                x, y = CELLS - 1 - x, CELLS - 1 - y
            x, y = y, x
        s >>= 1
    return d


def cell(value, low, high):
    return min(CELLS - 1, max(0, int((value - low) / (high - low) * CELLS)))


def location_key(place):
    return hilbert_index(cell(place["lng"], -180, 180), cell(place["lat"], -90, 90)), place["osm_id"]


def sorted_by_location(places):
    # 같은 가게 번호가 두 번 나오면 정렬 뒤 한 묶음에 나란히 들어가고, DB는 그런 묶음을 통째로 거절해요. 뒤에 나온 것만 남겨요.
    unique = {place["osm_id"]: place for place in places}
    return sorted(unique.values(), key=location_key)
