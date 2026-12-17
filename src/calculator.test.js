import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEgfr2021,
  calculateAgeBoundaries,
  calculateEllipsoidVolumeMm,
  calculateKidneyVolumeBreakdown,
  calculateTotalKidneyVolume,
  classifyAdpkd,
  projectEgfrByClassification,
} from './calculator.js';

test('ellipsoid equation averages sagittal and coronal lengths and converts mm³ to mL', () => {
  assert.ok(
    Math.abs(
      calculateEllipsoidVolumeMm({
        sagittalLengthMm: 100,
        coronalLengthMm: 110,
        widthMm: 50,
        depthMm: 40,
      }) - 109.955743,
    ) < 0.00001,
  );
});

test('invalid dimensions and total volumes are rejected', () => {
  assert.throws(
    () =>
      calculateEllipsoidVolumeMm({
        sagittalLengthMm: 0,
        coronalLengthMm: 110,
        widthMm: 50,
        depthMm: 40,
      }),
    RangeError,
  );
  assert.throws(
    () =>
      calculateTotalKidneyVolume({
        source: 'measured',
        measuredTkv: 0,
      }),
    RangeError,
  );
});

test('stereology TKV can be classified without ellipsoid dimensions', () => {
  const volumes = calculateKidneyVolumeBreakdown({
    source: 'measured',
    measuredTkv: 1000,
  });
  const result = classifyAdpkd({
    age: 50,
    heightM: 1.7,
    totalKidneyVolumeMl: volumes.totalKidneyVolumeMl,
  });

  assert.equal(volumes.totalKidneyVolumeMl, 1000);
  assert.equal(volumes.rightKidneyVolumeMl, null);
  assert.equal(volumes.leftKidneyVolumeMl, null);
  assert.equal(result.className, '1B');
});

test('age-adjusted limits use the published annual growth cutoffs', () => {
  const boundaries = calculateAgeBoundaries(50);
  assert.equal(boundaries.length, 4);
  assert.ok(Math.abs(boundaries[0].htTkv - 150 * 1.015 ** 50) < 0.000001);
  assert.ok(Math.abs(boundaries[3].htTkv - 150 * 1.06 ** 50) < 0.000001);
});

test('classification uses height-adjusted TKV and places exact cutoffs in the higher class', () => {
  const limits = calculateAgeBoundaries(50);
  const heightM = 1.7;

  assert.equal(
    classifyAdpkd({
      age: 50,
      heightM,
      totalKidneyVolumeMl: 249 * heightM,
    }).className,
    '1A',
  );

  limits.forEach((boundary, index) => {
    assert.equal(
      classifyAdpkd({
        age: 50,
        heightM,
        totalKidneyVolumeMl: boundary.htTkv * heightM,
      }).className,
      `1${String.fromCharCode(66 + index)}`,
    );
  });
});

test('invalid ages and heights are rejected', () => {
  assert.throws(() => calculateAgeBoundaries(14), RangeError);
  assert.throws(
    () => classifyAdpkd({ age: 50, heightM: 0.9, totalKidneyVolumeMl: 500 }),
    RangeError,
  );
});

test('2021 CKD-EPI calculates eGFR from creatinine, age, and sex', () => {
  const egfr = calculateEgfr2021({
    serumCreatinineMgDl: 1.2,
    age: 50,
    sex: 'male',
  });
  assert.ok(Math.abs(egfr - 73.67353) < 0.01);
});

test('future eGFR projection applies the published class and sex slope', () => {
  const projection = projectEgfrByClassification({
    currentEgfr: 73.67353,
    className: '1C',
    sex: 'male',
    years: 5,
  });
  assert.equal(projection.annualSlope, -2.63);
  assert.ok(Math.abs(projection.futureEgfr - 60.52353) < 0.01);
});

test('future eGFR projection rejects negative or out-of-range estimates', () => {
  assert.throws(
    () =>
      projectEgfrByClassification({
        currentEgfr: 10,
        className: '1E',
        sex: 'male',
        years: 5,
      }),
    RangeError,
  );
});
