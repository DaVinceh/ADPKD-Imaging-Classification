export const CLASS_BOUNDARIES = [
  { className: '1A', annualGrowth: 0.015 },
  { className: '1B', annualGrowth: 0.03 },
  { className: '1C', annualGrowth: 0.045 },
  { className: '1D', annualGrowth: 0.06 },
];

export function calculateEllipsoidVolume(lengthCm, widthCm, depthCm) {
  const measurements = [lengthCm, widthCm, depthCm];
  if (
    measurements.some(
      (measurement) =>
        !Number.isFinite(measurement) || measurement <= 0 || measurement > 40,
    )
  ) {
    throw new RangeError('Kidney dimensions must be between 0 and 40 cm.');
  }

  return (Math.PI / 6) * lengthCm * widthCm * depthCm;
}

export function calculateTotalKidneyVolume({
  source,
  measuredTkv,
  left,
  right,
}) {
  if (source === 'measured') {
    if (!Number.isFinite(measuredTkv) || measuredTkv <= 0 || measuredTkv > 50000) {
      throw new RangeError('Measured total kidney volume must be between 0 and 50,000 mL.');
    }
    return measuredTkv;
  }

  if (source === 'ellipsoid') {
    return (
      calculateEllipsoidVolume(left.length, left.width, left.depth) +
      calculateEllipsoidVolume(right.length, right.width, right.depth)
    );
  }

  throw new RangeError('Choose a supported total kidney volume method.');
}

export function calculateAgeBoundaries(age) {
  if (!Number.isFinite(age) || age < 15 || age > 80) {
    throw new RangeError('Age must be between 15 and 80 years.');
  }

  return CLASS_BOUNDARIES.map(({ className, annualGrowth }) => ({
    className,
    annualGrowth,
    htTkv: 150 * (1 + annualGrowth) ** age,
  }));
}

export function classifyAdpkd({ age, heightCm, totalKidneyVolumeMl }) {
  if (!Number.isFinite(heightCm) || heightCm < 100 || heightCm > 250) {
    throw new RangeError('Height must be between 100 and 250 cm.');
  }
  if (
    !Number.isFinite(totalKidneyVolumeMl) ||
    totalKidneyVolumeMl <= 0 ||
    totalKidneyVolumeMl > 50000
  ) {
    throw new RangeError('Total kidney volume must be between 0 and 50,000 mL.');
  }

  const boundaries = calculateAgeBoundaries(age);
  const htTkv = totalKidneyVolumeMl / (heightCm / 100);
  const matchedBoundary = boundaries.find((boundary) => htTkv < boundary.htTkv);
  const className = matchedBoundary
    ? matchedBoundary.className
    : '1E';

  return {
    className,
    htTkv,
    totalKidneyVolumeMl,
    heightCm,
    age,
    boundaries,
  };
}
