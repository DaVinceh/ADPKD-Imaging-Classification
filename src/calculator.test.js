import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAgeBoundaries,
  calculateEllipsoidVolume,
  calculateTotalKidneyVolume,
  classifyAdpkd,
} from './calculator.js';

test('ellipsoid equation returns the volume of one kidney in mL', () => {
  assert.ok(
    Math.abs(calculateEllipsoidVolume(10, 5, 4) - 104.719755) < 0.00001,
  );
});

test('invalid dimensions and total volumes are rejected', () => {
  assert.throws(() => calculateEllipsoidVolume(0, 5, 4), RangeError);
  assert.throws(
    () =>
      calculateTotalKidneyVolume({
        source: 'measured',
        measuredTkv: 0,
      }),
    RangeError,
  );
});

test('age-adjusted limits use the published annual growth cutoffs', () => {
  const boundaries = calculateAgeBoundaries(50);
  assert.equal(boundaries.length, 4);
  assert.ok(Math.abs(boundaries[0].htTkv - 150 * 1.015 ** 50) < 0.000001);
  assert.ok(Math.abs(boundaries[3].htTkv - 150 * 1.06 ** 50) < 0.000001);
});

test('classification uses height-adjusted TKV and places exact cutoffs in the higher class', () => {
  const limits = calculateAgeBoundaries(50);
  const heightCm = 170;

  assert.equal(
    classifyAdpkd({
      age: 50,
      heightCm,
      totalKidneyVolumeMl: 249 * (heightCm / 100),
    }).className,
    '1A',
  );

  limits.forEach((boundary, index) => {
    assert.equal(
      classifyAdpkd({
        age: 50,
        heightCm,
        totalKidneyVolumeMl: (boundary.htTkv * heightCm) / 100,
      }).className,
      `1${String.fromCharCode(66 + index)}`,
    );
  });
});

test('invalid ages and heights are rejected', () => {
  assert.throws(() => calculateAgeBoundaries(14), RangeError);
  assert.throws(
    () => classifyAdpkd({ age: 50, heightCm: 90, totalKidneyVolumeMl: 500 }),
    RangeError,
  );
});
