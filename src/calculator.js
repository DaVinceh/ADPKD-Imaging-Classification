export const CLASS_BOUNDARIES = [
  { className: '1A', annualGrowth: 0.015 },
  { className: '1B', annualGrowth: 0.03 },
  { className: '1C', annualGrowth: 0.045 },
  { className: '1D', annualGrowth: 0.06 },
];

export const EGFR_SLOPES = {
  male: { '1A': -0.23, '1B': -1.33, '1C': -2.63, '1D': -3.48, '1E': -4.78 },
  female: { '1A': 0.03, '1B': -1.13, '1C': -2.43, '1D': -3.29, '1E': -4.58 },
};

export function calculateEllipsoidVolumeMm({
  sagittalLengthMm,
  coronalLengthMm,
  widthMm,
  depthMm,
}) {
  const measurements = [sagittalLengthMm, coronalLengthMm, widthMm, depthMm];
  if (
    measurements.some(
      (measurement) =>
        !Number.isFinite(measurement) || measurement <= 0 || measurement > 400,
    )
  ) {
    throw new RangeError('Kidney dimensions must be between 0 and 400 mm.');
  }

  const meanLengthMm = (sagittalLengthMm + coronalLengthMm) / 2;
  return ((Math.PI / 6) * meanLengthMm * widthMm * depthMm) / 1000;
}

export function calculateKidneyVolumeBreakdown({ source, measuredTkv, left, right }) {
  if (source === 'measured') {
    if (!Number.isFinite(measuredTkv) || measuredTkv <= 0 || measuredTkv > 50000) {
      throw new RangeError('Measured total kidney volume must be between 0 and 50,000 mL.');
    }
    return { leftKidneyVolumeMl: null, rightKidneyVolumeMl: null, totalKidneyVolumeMl: measuredTkv };
  }

  if (source === 'ellipsoid') {
    const leftKidneyVolumeMl = calculateEllipsoidVolumeMm(left);
    const rightKidneyVolumeMl = calculateEllipsoidVolumeMm(right);
    return {
      leftKidneyVolumeMl,
      rightKidneyVolumeMl,
      totalKidneyVolumeMl: leftKidneyVolumeMl + rightKidneyVolumeMl,
    };
  }

  throw new RangeError('Choose a supported total kidney volume method.');
}

export function calculateTotalKidneyVolume(input) {
  return calculateKidneyVolumeBreakdown(input).totalKidneyVolumeMl;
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

export function classifyAdpkd({ age, heightM, totalKidneyVolumeMl }) {
  if (!Number.isFinite(heightM) || heightM < 1 || heightM > 2.5) {
    throw new RangeError('Height must be between 1 and 2.5 m.');
  }
  if (
    !Number.isFinite(totalKidneyVolumeMl) ||
    totalKidneyVolumeMl <= 0 ||
    totalKidneyVolumeMl > 50000
  ) {
    throw new RangeError('Total kidney volume must be between 0 and 50,000 mL.');
  }

  const boundaries = calculateAgeBoundaries(age);
  const htTkv = totalKidneyVolumeMl / heightM;
  const matchedBoundary = boundaries.find((boundary) => htTkv < boundary.htTkv);
  const className = matchedBoundary
    ? matchedBoundary.className
    : '1E';

  return {
    className,
    htTkv,
    totalKidneyVolumeMl,
    heightM,
    age,
    boundaries,
  };
}

export function calculateEgfr2021({ serumCreatinineMgDl, age, sex }) {
  if (
    !Number.isFinite(serumCreatinineMgDl) ||
    serumCreatinineMgDl < 0.1 ||
    serumCreatinineMgDl > 20
  ) {
    throw new RangeError('Serum creatinine must be between 0.1 and 20 mg/dL.');
  }
  if (!Number.isFinite(age) || age < 18 || age > 120) {
    throw new RangeError('The 2021 CKD-EPI equation is intended for adults aged 18 or older.');
  }
  if (sex !== 'male' && sex !== 'female') {
    throw new RangeError('Choose male or female for the CKD-EPI equation.');
  }

  const kappa = sex === 'female' ? 0.7 : 0.9;
  const alpha = sex === 'female' ? -0.241 : -0.302;
  const creatinineRatio = serumCreatinineMgDl / kappa;
  const sexFactor = sex === 'female' ? 1.012 : 1;

  return (
    142 *
    Math.min(creatinineRatio, 1) ** alpha *
    Math.max(creatinineRatio, 1) ** -1.2 *
    0.9938 ** age *
    sexFactor
  );
}

export function projectEgfrByClassification({ currentEgfr, className, sex, years }) {
  if (!Number.isFinite(currentEgfr) || currentEgfr <= 0 || currentEgfr > 200) {
    throw new RangeError('Current eGFR must be between 0 and 200 mL/min/1.73 m².');
  }
  if (!EGFR_SLOPES[sex] || !Number.isFinite(EGFR_SLOPES[sex][className])) {
    throw new RangeError('Choose a valid sex and ADPKD class from 1A to 1E.');
  }
  if (!Number.isFinite(years) || years < 0 || years > 15) {
    throw new RangeError('Projection time must be between 0 and 15 years.');
  }

  const annualSlope = EGFR_SLOPES[sex][className];
  const futureEgfr = currentEgfr + annualSlope * years;
  if (futureEgfr < 0) {
    throw new RangeError(
      'This linear projection falls below zero and is not interpretable. Try a shorter time interval.',
    );
  }

  return { currentEgfr, annualSlope, years, futureEgfr };
}
