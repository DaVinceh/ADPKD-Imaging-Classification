import { useState } from 'react';
import {
  calculateEgfr2021,
  calculateKidneyVolumeBreakdown,
  classifyAdpkd,
  projectEgfrByClassification,
} from './calculator.js';

const initialInputs = {
  age: '',
  heightM: '',
  morphology: '',
  source: 'ellipsoid',
  priorVolumeSource: 'calculator',
  measuredTkv: '',
  left: {
    sagittalLengthMm: '',
    coronalLengthMm: '',
    widthMm: '',
    depthMm: '',
  },
  right: {
    sagittalLengthMm: '',
    coronalLengthMm: '',
    widthMm: '',
    depthMm: '',
  },
};

const initialEgfrInputs = {
  creatinine: '',
  sex: '',
  years: '',
};

const classDescriptions = {
  '1A': 'Lowest estimated kidney growth range',
  '1B': 'Lower estimated kidney growth range',
  '1C': 'Intermediate estimated kidney growth range',
  '1D': 'Higher estimated kidney growth range',
  '1E': 'Highest estimated kidney growth range',
};

const numberFormat = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 1,
});

const slopeFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function getLiveVolumeBreakdown(inputs) {
  const kidneyValues = [inputs.left, inputs.right];
  if (
    kidneyValues.some((kidney) =>
      Object.values(kidney).some((value) => {
        const measurement = Number(value);
        return value === '' || !Number.isFinite(measurement) || measurement < 1 || measurement > 400;
      }),
    )
  ) {
    return null;
  }

  const toNumbers = (kidney) =>
    Object.fromEntries(Object.entries(kidney).map(([key, value]) => [key, Number(value)]));

  return calculateKidneyVolumeBreakdown({
    source: 'ellipsoid',
    left: toNumbers(inputs.left),
    right: toNumbers(inputs.right),
  });
}

function getClassificationVolumeBreakdown(inputs, calculatedVolumes) {
  if (inputs.source !== 'measured') return null;
  if (inputs.priorVolumeSource === 'stereology') {
    const measuredTkv = Number(inputs.measuredTkv);
    if (
      inputs.measuredTkv === '' ||
      !Number.isFinite(measuredTkv) ||
      measuredTkv <= 0 ||
      measuredTkv > 50000
    ) {
      return null;
    }
    return calculateKidneyVolumeBreakdown({ source: 'measured', measuredTkv });
  }
  return calculatedVolumes;
}

function getLiveClassification(inputs, volumes) {
  const age = Number(inputs.age);
  const heightM = Number(inputs.heightM);
  if (
    inputs.source !== 'measured' ||
    !volumes ||
    volumes.totalKidneyVolumeMl > 50000 ||
    inputs.morphology !== 'typical' ||
    inputs.age === '' ||
    inputs.heightM === '' ||
    !Number.isFinite(age) ||
    !Number.isFinite(heightM) ||
    age < 15 ||
    age > 80 ||
    heightM < 1 ||
    heightM > 2.5
  ) {
    return null;
  }

  return {
    ...classifyAdpkd({
      age,
      heightM,
      totalKidneyVolumeMl: volumes.totalKidneyVolumeMl,
    }),
    ...volumes,
  };
}

function getClassificationStatus(inputs, volumes, calculatedVolumes) {
  if (inputs.source !== 'measured') return null;
  if (inputs.priorVolumeSource === 'stereology' && !volumes) {
    return 'Enter a stereology kidney volume between 0.1 and 50,000 mL.';
  }
  if (!volumes && !calculatedVolumes) {
    return 'Enter kidney dimensions in the MRI / CT menu first.';
  }
  if (!volumes) return 'Enter a valid kidney volume to see the classification.';
  if (volumes.totalKidneyVolumeMl > 50000) {
    return 'Total kidney volume must be 50,000 mL or less. Check the dimensions.';
  }
  if (inputs.age === '' || inputs.heightM === '') {
    return 'Enter age and height to see the classification.';
  }

  const age = Number(inputs.age);
  const heightM = Number(inputs.heightM);
  if (!Number.isFinite(age) || age < 15 || age > 80) {
    return 'Age must be between 15 and 80 years.';
  }
  if (!Number.isFinite(heightM) || heightM < 1 || heightM > 2.5) {
    return 'Height must be between 1 and 2.5 m.';
  }
  if (inputs.morphology === '') {
    return 'Select the imaging morphology to see the classification.';
  }
  if (inputs.morphology !== 'typical') {
    return 'This classification is intended only for typical, bilateral diffuse ADPKD morphology.';
  }
  return null;
}

function NumberField({ label, value, onChange, unit, min, max, step = 'any' }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <span className="input-wrap">
        <input
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={onChange}
          required
        />
        <span className="input-unit">{unit}</span>
      </span>
    </label>
  );
}

function KidneyDimensions({ side, values, onChange }) {
  return (
    <fieldset className="kidney-fields">
      <legend>{side} kidney</legend>
      {[
        ['sagittalLengthMm', 'Sagittal length'],
        ['coronalLengthMm', 'Coronal length'],
        ['widthMm', 'Width'],
        ['depthMm', 'Depth'],
      ].map(([key, label]) => (
        <NumberField
          key={key}
          label={label}
          unit="mm"
          min="1"
          max="400"
          value={values[key]}
          onChange={(event) => onChange(side.toLowerCase(), key, event.target.value)}
        />
      ))}
    </fieldset>
  );
}

function Icon({ name }) {
  if (name === 'kidney') {
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d="M22.8 5.3c-6.1-1.6-12.1 2.4-13.7 9.4-1.7 7.3 1.6 14.4 7.4 15.8 3.3.8 6.1-1.3 6.7-4.3.5-2.5-.8-4.6-.6-7.1.2-2.8 2-4.1 5.5-4.6 3.5-.5 4.4-6.9-5.3-9.2Z" />
        <path d="M21 20.8c1.3 3.8 5.1 5.3 9.1 5.3" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 10h12M10 4v12" />
    </svg>
  );
}

function App() {
  const [inputs, setInputs] = useState(initialInputs);
  const [egfrInputs, setEgfrInputs] = useState(initialEgfrInputs);
  const [egfrResult, setEgfrResult] = useState(null);
  const [egfrError, setEgfrError] = useState('');
  const liveVolumes = getLiveVolumeBreakdown(inputs);
  const classificationVolumes = getClassificationVolumeBreakdown(inputs, liveVolumes);
  const liveClassification = getLiveClassification(inputs, classificationVolumes);
  const displayedResult = liveClassification;
  const classificationStatus = getClassificationStatus(inputs, classificationVolumes, liveVolumes);
  const liveHtTkv =
    classificationVolumes && Number(inputs.heightM) >= 1 && Number(inputs.heightM) <= 2.5
      ? classificationVolumes.totalKidneyVolumeMl / Number(inputs.heightM)
      : null;

  function updateField(key, value) {
    setEgfrResult(null);
    setEgfrError('');
    setInputs((current) => ({ ...current, [key]: value }));
  }

  function updateKidney(side, dimension, value) {
    setEgfrResult(null);
    setEgfrError('');
    setInputs((current) => ({
      ...current,
      [side]: { ...current[side], [dimension]: value },
    }));
  }

  function updateEgfrField(key, value) {
    setEgfrResult(null);
    setEgfrError('');
    setEgfrInputs((current) => ({ ...current, [key]: value }));
  }

  function loadClassificationExample(source, priorVolumeSource = 'calculator') {
    setInputs({
      age: '50',
      heightM: '1.7',
      morphology: 'typical',
      source,
      priorVolumeSource,
      measuredTkv: priorVolumeSource === 'stereology' ? '1000' : '',
      left: {
        sagittalLengthMm: '132',
        coronalLengthMm: '135',
        widthMm: '78',
        depthMm: '73',
      },
      right: {
        sagittalLengthMm: '140',
        coronalLengthMm: '142',
        widthMm: '80',
        depthMm: '75',
      },
    });
    setEgfrResult(null);
    setEgfrError('');
  }

  function loadEgfrExample() {
    setInputs({
      age: '50',
      heightM: '1.7',
      morphology: 'typical',
      source: 'measured',
      priorVolumeSource: 'stereology',
      measuredTkv: '1500',
      left: {
        sagittalLengthMm: '132',
        coronalLengthMm: '135',
        widthMm: '78',
        depthMm: '73',
      },
      right: {
        sagittalLengthMm: '140',
        coronalLengthMm: '142',
        widthMm: '80',
        depthMm: '75',
      },
    });
    setEgfrInputs({
      creatinine: '1.2',
      sex: 'male',
      years: '5',
    });
    setEgfrResult(null);
    setEgfrError('');
  }

  function handleEgfrSubmit(event) {
    event.preventDefault();
    setEgfrError('');
    setEgfrResult(null);

    try {
      if (!liveClassification) {
        throw new RangeError('Complete the ADPKD classification section above before estimating eGFR.');
      }

      const currentEgfr = calculateEgfr2021({
        serumCreatinineMgDl: Number(egfrInputs.creatinine),
        age: liveClassification.age,
        sex: egfrInputs.sex,
      });
      const projection = projectEgfrByClassification({
        currentEgfr,
        className: liveClassification.className,
        sex: egfrInputs.sex,
        years: Number(egfrInputs.years),
      });

      setEgfrResult({ ...projection, className: liveClassification.className });
    } catch (calculationError) {
      setEgfrError(calculationError.message);
    }
  }

  function resetForm() {
    setInputs(initialInputs);
    setEgfrResult(null);
    setEgfrError('');
  }

  const numberOfClasses = 5;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="KPJU home">
          <span className="brand-mark"><Icon name="kidney" /></span>
          <span className="brand-text">
            <strong>KPJU</strong>
            <span>Kidney Health</span>
          </span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#calculator">Calculator</a>
          <a href="#egfr">eGFR estimate</a>
          <a href="#method">Method</a>
          <a href="#safety">Important information</a>
        </nav>
        <span className="topbar-status"><i /> Research tool</span>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-content">
            <div className="eyebrow"><span /> ADPKD IMAGING CLASSIFICATION</div>
            <h1>Make kidney volume<br /><em>easier to understand.</em></h1>
            <p className="hero-copy">
              An educational calculator for height-adjusted total kidney volume
              and imaging-based ADPKD risk classification.
            </p>
            <div className="hero-meta">
              <span><b>01</b> Enter measurements</span>
              <span className="meta-line" />
              <span><b>02</b> Review the estimate</span>
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="kidney-illustration">
              <div className="kidney-shape kidney-left"><span /></div>
              <div className="kidney-shape kidney-right"><span /></div>
              <div className="center-vessel" />
              <div className="art-dot dot-one" />
              <div className="art-dot dot-two" />
            </div>
            <div className="art-caption"><span /> IMAGING-BASED ASSESSMENT</div>
          </div>
        </section>

        <section className="trust-row" aria-label="Calculator attributes">
          <div><span className="trust-icon">01</span><span><strong>Evidence-informed</strong><small>Based on published research</small></span></div>
          <div><span className="trust-icon">02</span><span><strong>Transparent</strong><small>Formulas shown below</small></span></div>
          <div><span className="trust-icon">03</span><span><strong>Private by design</strong><small>Calculations stay in your browser</small></span></div>
        </section>

        <section className="calculator-layout" id="calculator">
          <div className="form-column">
            <div className="section-heading">
              <div>
                <span className="section-kicker">CLINICAL WORKSHEET</span>
                <h2>Enter assessment details</h2>
              </div>
              <span className="step-count">STEP <b>01</b> / 02</span>
            </div>

            <div>
              <div className="card">
                <div className="card-heading">
                  <span className="card-icon"><Icon name="plus" /></span>
                  <div><h3>Choose TKV menu</h3><p>Enter MRI/CT dimensions, then use the prior measured / stereology menu for patient measurements and classification.</p></div>
                </div>
                <div className="method-options">
                  <label className={`method-option ${inputs.source === 'ellipsoid' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="volume-method"
                      value="ellipsoid"
                      checked={inputs.source === 'ellipsoid'}
                      onChange={() => updateField('source', 'ellipsoid')}
                    />
                    <span><strong>MRI / CT ellipsoid</strong><small>Enter kidney dimensions and see volumes update</small></span>
                    <span className="radio-dot" />
                  </label>
                  <label className={`method-option ${inputs.source === 'measured' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="volume-method"
                      value="measured"
                      checked={inputs.source === 'measured'}
                      onChange={() => updateField('source', 'measured')}
                    />
                    <span><strong>Prior measured / stereology</strong><small>Use MRI/CT TKV with age and height for classification</small></span>
                    <span className="radio-dot" />
                  </label>
                </div>
              </div>

              {inputs.source === 'ellipsoid' ? (
                <div className="card">
                  <div className="card-heading">
                    <span className="card-icon"><Icon name="plus" /></span>
                    <div><h3>MRI / CT ellipsoid</h3><p>Enter image dimensions manually. Kidney volumes and TKV update automatically.</p></div>
                  </div>
                  <div className="kidney-grid">
                    <KidneyDimensions side="Right" values={inputs.right} onChange={updateKidney} />
                    <KidneyDimensions side="Left" values={inputs.left} onChange={updateKidney} />
                    <p className="ellipsoid-note">
                      Length is the mean of sagittal and coronal measurements. Volumes are converted from mm³ to mL, then added.
                    </p>
                  </div>
                  <div className="live-volume-preview" aria-live="polite">
                    {liveVolumes ? (
                      <>
                        <div className="live-volume-grid">
                          <span>Right kidney volume <strong>{numberFormat.format(liveVolumes.rightKidneyVolumeMl)} mL</strong></span>
                          <span>Left kidney volume <strong>{numberFormat.format(liveVolumes.leftKidneyVolumeMl)} mL</strong></span>
                          <span>Total kidney volume (TKV) <strong>{numberFormat.format(liveVolumes.totalKidneyVolumeMl)} mL</strong></span>
                        </div>
                        <p>Updated automatically from the dimensions above.</p>
                      </>
                    ) : (
                      <p>Enter all four MRI/CT dimensions for both kidneys to calculate the kidney volumes and TKV.</p>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="card">
                    <div className="card-heading">
                      <span className="card-icon"><Icon name="plus" /></span>
                      <div><h3>Choose classification method</h3><p>Select how the total kidney volume is supplied.</p></div>
                    </div>
                    <div className="method-options">
                      <label className={`method-option ${inputs.priorVolumeSource === 'calculator' ? 'selected' : ''}`}>
                        <input
                          type="radio"
                          name="prior-volume-source"
                          value="calculator"
                          checked={inputs.priorVolumeSource === 'calculator'}
                          onChange={() => updateField('priorVolumeSource', 'calculator')}
                        />
                        <span><strong>ADPKD Classification using Kidney Volume Calculator</strong><small>Use TKV calculated from the MRI / CT dimensions</small></span>
                        <span className="radio-dot" />
                      </label>
                      <label className={`method-option ${inputs.priorVolumeSource === 'stereology' ? 'selected' : ''}`}>
                        <input
                          type="radio"
                          name="prior-volume-source"
                          value="stereology"
                          checked={inputs.priorVolumeSource === 'stereology'}
                          onChange={() => updateField('priorVolumeSource', 'stereology')}
                        />
                        <span><strong>ADPKD Classification if Kidney Volume previously calculated by Stereology</strong><small>Enter the previously measured TKV in mL</small></span>
                        <span className="radio-dot" />
                      </label>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card-heading">
                      <span className="card-icon"><Icon name="plus" /></span>
                      <div><h3>Patient measurements</h3><p>Enter patient age and height to calculate HtTKV and determine the classification.</p></div>
                    </div>
                    <div className={`field-grid ${inputs.priorVolumeSource === 'stereology' ? 'three-up' : 'two-up'}`}>
                      <NumberField
                        label="Age"
                        unit="years"
                        min="15"
                        max="80"
                        step="1"
                        value={inputs.age}
                        onChange={(event) => updateField('age', event.target.value)}
                      />
                      <NumberField
                        label="Patient height"
                        unit="m"
                        min="1"
                        max="2.5"
                        value={inputs.heightM}
                        onChange={(event) => updateField('heightM', event.target.value)}
                      />
                      {inputs.priorVolumeSource === 'stereology' && (
                        <NumberField
                          label="Kidney volume (TKV)"
                          unit="mL"
                          min="0.1"
                          max="50000"
                          value={inputs.measuredTkv}
                          onChange={(event) => updateField('measuredTkv', event.target.value)}
                        />
                      )}
                    </div>
                    <div className="morphology-check">
                      <label className="select-label" htmlFor="morphology">
                        Imaging morphology
                      </label>
                      <select
                        id="morphology"
                        value={inputs.morphology}
                        onChange={(event) => updateField('morphology', event.target.value)}
                        required
                      >
                        <option value="">Select an imaging assessment</option>
                        <option value="typical">Typical, bilateral diffuse pattern confirmed</option>
                        <option value="atypical">Atypical or uncertain pattern</option>
                      </select>
                      <p className="field-hint">
                        The 1A–1E method is not intended for atypical morphology.
                      </p>
                    </div>
                  </div>

                  <div className="card">
                    <div className="card-heading">
                      <span className="card-icon"><Icon name="plus" /></span>
                      <div>
                        <h3>Kidney volume for classification</h3>
                        <p>
                          {inputs.priorVolumeSource === 'calculator'
                            ? 'TKV is calculated from the MRI / CT dimensions.'
                            : 'TKV is taken from the stereology measurement entered above.'}
                        </p>
                      </div>
                    </div>
                    <div className="live-volume-preview" aria-live="polite">
                      {classificationVolumes ? (
                        <>
                          <div className="live-volume-grid">
                            <span>Total kidney volume (TKV) <strong>{numberFormat.format(classificationVolumes.totalKidneyVolumeMl)} mL</strong></span>
                            {liveHtTkv !== null && (
                              <span>Height-adjusted TKV <strong>{numberFormat.format(liveHtTkv)} mL/m</strong></span>
                            )}
                          </div>
                          <p>Age and height are used to calculate HtTKV and classification.</p>
                        </>
                      ) : inputs.priorVolumeSource === 'calculator' ? (
                        <p>Enter all four dimensions for both kidneys in the MRI / CT menu to calculate TKV.</p>
                      ) : (
                        <p>Enter the previously calculated stereology kidney volume above.</p>
                      )}
                    </div>
                    {inputs.priorVolumeSource === 'calculator' && (
                      <button
                        className="reset-button"
                        type="button"
                        onClick={() => updateField('source', 'ellipsoid')}
                      >
                        {liveVolumes ? 'Edit MRI / CT dimensions' : 'Enter MRI / CT dimensions'}
                      </button>
                    )}
                  </div>
                </>
              )}

              <div className="sample-actions">
                <span>Try sample data:</span>
                <button type="button" onClick={() => loadClassificationExample('ellipsoid')}>MRI / CT dimensions</button>
                <button type="button" onClick={() => loadClassificationExample('measured')}>Kidney calculator classification</button>
                <button type="button" onClick={() => loadClassificationExample('measured', 'stereology')}>Stereology classification</button>
              </div>

              <div className="form-actions">
                <button className="reset-button" type="button" onClick={resetForm}>
                  Clear form
                </button>
              </div>
            </div>
          </div>

          <aside className="result-column" aria-live="polite">
            <div className={`result-card ${displayedResult ? 'has-result' : ''}`}>
              <div className="result-topline"><span>YOUR RESULT</span><span className="result-symbol">↗</span></div>
              {displayedResult ? (
                <>
                  <div className={`class-circle class-${displayedResult.className.toLowerCase()}`}>
                    <span>CLASS</span><strong>{displayedResult.className}</strong>
                  </div>
                  <h2>{classDescriptions[displayedResult.className]}</h2>
                  <p className="result-context">
                    Estimated height-adjusted TKV falls in the {displayedResult.className} range
                    for age {displayedResult.age}.
                  </p>
                  <div className="result-stats">
                    <div><span>Height-adjusted TKV</span><strong>{numberFormat.format(displayedResult.htTkv)} <small>mL/m</small></strong></div>
                    <div><span>Total kidney volume</span><strong>{numberFormat.format(displayedResult.totalKidneyVolumeMl)} <small>mL</small></strong></div>
                    {displayedResult.rightKidneyVolumeMl !== null && (
                      <>
                        <div><span>Right kidney volume</span><strong>{numberFormat.format(displayedResult.rightKidneyVolumeMl)} <small>mL</small></strong></div>
                        <div><span>Left kidney volume</span><strong>{numberFormat.format(displayedResult.leftKidneyVolumeMl)} <small>mL</small></strong></div>
                      </>
                    )}
                  </div>
                  <div className="class-scale" aria-label={`Classification 1A to 1E; result is ${displayedResult.className}`}>
                    {Array.from({ length: numberOfClasses }, (_, index) => {
                      const className = `1${String.fromCharCode(65 + index)}`;
                      return <span key={className} className={className === displayedResult.className ? 'active' : ''}>{className}</span>;
                    })}
                  </div>
                  <div className="result-caveat">
                    <span>i</span>
                    <p>Interpret with clinical context and the original imaging. This estimate is not a diagnosis or treatment recommendation.</p>
                  </div>
                  <button className="print-button" type="button" onClick={() => window.print()}>
                    Print this summary <span aria-hidden="true">↗</span>
                  </button>
                </>
              ) : (
                <div className="empty-result">
                  <div className="result-placeholder"><span>1A</span><i /><span>1E</span></div>
                  <h2>Your result<br />will appear here.</h2>
                  <p>
                    {inputs.source === 'ellipsoid'
                      ? 'View kidney volumes in the MRI / CT menu. Switch to Prior measured / stereology to enter patient measurements and see classification.'
                      : classificationStatus}
                  </p>
                  <div className="empty-divider" />
                  <div className="private-note"><span>✓</span> No patient information is stored or transmitted.</div>
                </div>
              )}
            </div>
            <div className="side-note">
              <span className="side-note-icon">!</span>
              <p><strong>Clinical review required</strong><br />This educational tool should not be used as the sole basis for clinical decisions.</p>
            </div>
          </aside>
        </section>

        <section className="egfr-layout" id="egfr">
          <div className="egfr-form-column">
            <div className="section-heading">
              <div>
                <span className="section-kicker">RESEARCH-MODEL PROJECTION</span>
                <h2>Estimate current and future eGFR</h2>
              </div>
              <span className="step-count">OPTIONAL</span>
            </div>
            <form noValidate className="card egfr-form" onSubmit={handleEgfrSubmit}>
              <div className="card-heading">
                <span className="card-icon"><Icon name="plus" /></span>
                <div>
                  <h3>eGFR inputs</h3>
                  <p>Current eGFR uses the 2021 CKD-EPI equation. Age and ADPKD class are filled from the classification above.</p>
                </div>
              </div>
              <p className="field-hint egfr-auto-values">
                Age: <strong>{liveClassification ? `${liveClassification.age} years` : 'Complete classification above'}</strong>
                {' · '}
                ADPKD class: <strong>{liveClassification?.className || 'Not available'}</strong>
              </p>
              <div className="egfr-fields">
                <NumberField
                  label="Serum creatinine"
                  unit="mg/dL"
                  min="0.1"
                  max="20"
                  value={egfrInputs.creatinine}
                  onChange={(event) => updateEgfrField('creatinine', event.target.value)}
                />
                <label className="field">
                  <span className="field-label">Sex used by CKD-EPI equation</span>
                  <select
                    value={egfrInputs.sex}
                    onChange={(event) => updateEgfrField('sex', event.target.value)}
                    required
                  >
                    <option value="">Select</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                  </select>
                </label>
                <NumberField
                  label="Projection time"
                  unit="years"
                  min="0"
                  max="15"
                  value={egfrInputs.years}
                  onChange={(event) => updateEgfrField('years', event.target.value)}
                />
              </div>
              {egfrError && <div className="error-message" role="alert">{egfrError}</div>}
              <div className="form-actions">
                <button className="primary-button" type="submit">
                  Calculate eGFR <span aria-hidden="true">→</span>
                </button>
                <button className="reset-button" type="button" onClick={loadEgfrExample}>
                  Load sample data
                </button>
              </div>
            </form>
          </div>
          <aside className={`egfr-result-card ${egfrResult ? 'has-result' : ''}`} aria-live="polite">
            <span className="section-kicker">CALCULATED RESULTS</span>
            {egfrResult ? (
              <>
                <h3>Current eGFR</h3>
                <strong className="egfr-value">{numberFormat.format(egfrResult.currentEgfr)} <small>mL/min/1.73m²</small></strong>
                <div className="egfr-projection">
                  <span>Class {egfrResult.className} annual slope</span>
                  <b>{slopeFormat.format(egfrResult.annualSlope)} <small>mL/min/1.73m²/year</small></b>
                </div>
                <h3>Illustrative eGFR after {egfrResult.years} years</h3>
                <strong className="egfr-value future-value">{numberFormat.format(egfrResult.futureEgfr)} <small>mL/min/1.73m²</small></strong>
                <p className="projection-disclaimer">A cohort-based linear estimate, not an individualized forecast.</p>
              </>
            ) : (
              <div className="egfr-empty">
                <h3>Results appear here</h3>
                <p>Complete the classification above, then enter serum creatinine, sex, and projection time.</p>
              </div>
            )}
          </aside>
        </section>

        <section className="method-section" id="method">
          <div className="method-intro">
            <span className="section-kicker">HOW THE ESTIMATE WORKS</span>
            <h2>Clear inputs.<br /><em>Visible calculations.</em></h2>
            <p>
              The published imaging framework classifies typical ADPKD using
              age-adjusted height-adjusted total kidney volume (HtTKV).
            </p>
          </div>
          <div className="formula-list">
            <article className="formula-item">
              <span className="formula-number">01</span>
              <div>
                <h3>Estimate each kidney’s volume</h3>
                <p className="equation">V (mL) = (π ÷ 6) × ((sagittal + coronal) ÷ 2) × width × depth ÷ 1000</p>
                <p className="formula-detail">All four image measurements are entered in mm. The sagittal and coronal lengths are averaged; mm³ is divided by 1000 to convert to mL. Calculate each kidney separately, then add them.</p>
              </div>
            </article>
            <article className="formula-item">
              <span className="formula-number">02</span>
              <div>
                <h3>Adjust total volume for height</h3>
                <p className="equation">HtTKV = TKV ÷ height (m)</p>
                <p className="formula-detail">Use height in meters. TKV is either calculated from MRI / CT dimensions or entered from a stereology measurement; height is used to calculate HtTKV.</p>
              </div>
            </article>
            <article className="formula-item">
              <span className="formula-number">03</span>
              <div>
                <h3>Compare with age-specific limits</h3>
                <p className="equation">Limit = 150 × (1 + r)<sup>age</sup></p>
                <p className="formula-detail">Use r = 0.015, 0.03, 0.045, and 0.06 for boundaries C1–C4. Class 1A is below C1; 1B is C1–C2; 1C is C2–C3; 1D is C3–C4; 1E is at or above C4.</p>
              </div>
            </article>
            <div className="formula-example">
              <span className="example-tag">FORMULA REFERENCE</span>
              <p>Age boundaries correspond to estimated annual TKV growth rates of <strong>1.5%, 3.0%, 4.5%, and 6.0%</strong>.</p>
            </div>
            <article className="formula-item egfr-equation">
              <span className="formula-number">04</span>
              <div>
                <h3>Calculate current eGFR (2021 CKD-EPI)</h3>
                <p className="equation">142 × min(Scr/κ, 1)<sup>α</sup> × max(Scr/κ, 1)<sup>−1.2</sup> × 0.9938<sup>Age</sup> × 1.012 (female)</p>
                <p className="formula-detail">Scr is an IDMS-standardized serum creatinine in mg/dL. For females κ=0.7 and α=−0.241; for males κ=0.9 and α=−0.302.</p>
              </div>
            </article>
            <article className="formula-item egfr-equation">
              <span className="formula-number">05</span>
              <div>
                <h3>Project future eGFR using class-specific study slopes</h3>
                <p className="equation">Future eGFR = current eGFR + (class/sex slope × years)</p>
                <p className="formula-detail">Slopes (mL/min/1.73m²/year), male/female: 1A −0.23/0.03; 1B −1.33/−1.13; 1C −2.63/−2.43; 1D −3.48/−3.29; 1E −4.78/−4.58. These are cohort-average slopes at reference age 44 and eGFR 75, not individual predictions.</p>
              </div>
            </article>
          </div>
        </section>

        <section className="safety-section" id="safety">
          <div className="safety-icon">i</div>
          <div>
            <span className="section-kicker">IMPORTANT INFORMATION</span>
            <h2>For education and clinical review</h2>
            <p>
              This independent educational calculator is not a medical device and does
              not provide medical advice, diagnosis, or treatment recommendations.
              The classification applies to typical (class 1) morphology; atypical
              patterns require separate clinical and radiologic assessment. An
              ellipsoid estimate is an approximation and may differ from traced or
              stereologic volume measurements. Verify inputs and outputs with a
              qualified clinician before any clinical use. eGFR projections use
              historical cohort slopes and should not be used to predict an
              individual patient’s disease course.
            </p>
            <p className="privacy-disclosure">
              Calculations run locally in this browser. The app does not collect,
              save, or send patient measurements.
            </p>
          </div>
        </section>

        <section className="source-section">
          <div><span className="section-kicker">SOURCE</span><h2>Research reference</h2></div>
          <p>
            Irazabal MV, et al. <em>Imaging classification of autosomal dominant
            polycystic kidney disease: a simple model for selecting patients for
            clinical trials.</em> Journal of the American Society of Nephrology.
            2015;26(1):160–172. doi: <a href="https://doi.org/10.1681/ASN.2013101138" target="_blank" rel="noreferrer">10.1681/ASN.2013101138</a>.
            <br /><br />
            Current eGFR equation: National Kidney Foundation, <a href="https://www.kidney.org/ckd-epi-creatinine-equation-2021" target="_blank" rel="noreferrer">CKD-EPI Creatinine Equation (2021)</a>.
          </p>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#top">
          <span className="brand-mark"><Icon name="kidney" /></span>
          <span className="brand-text"><strong>KPJU</strong><span>Kidney Health</span></span>
        </a>
        <span>Independent educational tool · Not affiliated with the source research institution</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}

export default App;
