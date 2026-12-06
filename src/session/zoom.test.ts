import { describe, expect, it } from 'vitest';
import { planZoom } from './zoom';

describe('planZoom', () => {
  it('doubles the starting zoom on a plain 1–10 camera', () => {
    expect(planZoom({ min: 1, max: 10 }, 1)).toEqual({ base: 1, zoomed: 2 });
  });

  it('treats an iPhone that opens at 2 (ultra-wide is 1) as 1× = 2, 2× = 4', () => {
    expect(planZoom({ min: 1, max: 15 }, 2)).toEqual({ base: 2, zoomed: 4 });
  });

  it("works with Chrome's 100–400 PTZ scale", () => {
    expect(planZoom({ min: 100, max: 400 }, 100)).toEqual({ base: 100, zoomed: 200 });
  });

  it('falls back to the minimum when the current zoom is unknown', () => {
    expect(planZoom({ min: 1, max: 4 }, undefined)).toEqual({ base: 1, zoomed: 2 });
  });

  it('offers no 2× when the camera cannot reach it', () => {
    expect(planZoom({ min: 1, max: 1.5 }, 1)).toBeNull();
    expect(planZoom({ min: 1, max: 3 }, 2)).toBeNull();
  });

  it('offers no 2× when the browser exposes no usable zoom', () => {
    expect(planZoom(undefined, undefined)).toBeNull();
    expect(planZoom({ min: 1, max: 1 }, 1)).toBeNull();
    expect(planZoom({ min: 0, max: 4 }, 0)).toBeNull();
  });
});
