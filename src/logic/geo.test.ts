import { describe, expect, it } from '@jest/globals';
import { blockRoute, roadDistanceKm, samplePolyline } from './geo';
import { MOCK_CATALOG } from '../data/catalog';
import { DEFAULT_SETTINGS, checkDelivery } from './pricing';

describe('geo', () => {
  it('estimates road distance with a 1.25 factor, rounded to 0.1 km', () => {
    expect(roadDistanceKm({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(6.3);
    expect(roadDistanceKm({ x: 1, y: 1 }, { x: 1, y: 1 })).toBe(0);
  });
  it('builds a block route that starts and ends at the points', () => {
    const r = blockRoute({ x: 0, y: 0 }, { x: 2, y: 4 });
    expect(r[0]).toEqual({ x: 0, y: 0 });
    expect(r[r.length - 1]).toEqual({ x: 2, y: 4 });
  });
  it('samples a polyline evenly', () => {
    const s = samplePolyline([{ x: 0, y: 0 }, { x: 10, y: 0 }], 11);
    expect(s).toHaveLength(11);
    expect(s[5]).toEqual({ x: 5, y: 0 });
    expect(samplePolyline([], 5)).toEqual([]);
    expect(samplePolyline([{ x: 1, y: 1 }, { x: 1, y: 1 }], 3)).toHaveLength(3);
  });
});

describe('mock catalog', () => {
  const home = MOCK_CATALOG.addresses.find((a) => a.id === 'home')!;
  const dist = (id: string) => roadDistanceKm(MOCK_CATALOG.restaurants.find((r) => r.id === id)!.location, home.location);
  it('covers every distance slab from Home, plus one too far', () => {
    const slabs = MOCK_CATALOG.restaurants.map((r) => {
      const c = checkDelivery(roadDistanceKm(r.location, home.location), DEFAULT_SETTINGS);
      return c.ok ? c.slabIndex : -1;
    });
    expect(new Set(slabs)).toEqual(new Set([0, 1, 2, 3, -1]));
    expect(dist('chilika-shack')).toBeGreaterThan(15);
  });
  it('has unique ids and dishes for every restaurant', () => {
    const ids = MOCK_CATALOG.dishes.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    MOCK_CATALOG.restaurants.forEach((r) => {
      expect(MOCK_CATALOG.dishes.some((d) => d.restaurantId === r.id)).toBe(true);
    });
  });
});
