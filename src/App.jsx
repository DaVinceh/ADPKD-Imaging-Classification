import { useState } from 'react';
import {
  calculateTotalKidneyVolume,
  classifyAdpkd,
} from './calculator.js';

const initialInputs = {
  age: '',
  heightCm: '',
  morphology: '',
  source: 'measured',
  measuredTkv: '',
  left: { length: '', width: '', depth: '' },
  right: { length: '', width: '', depth: '' },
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
        ['length', 'Length'],
        ['width', 'Width'],
        ['depth', 'Depth'],
      ].map(([key, label]) => (
        <NumberField
          key={key}
          label={label}
          unit="cm"
          min="0.1"
          max="40"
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
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  function updateField(key, value) {
    setResult(null);
    setError('');
    setInputs((current) => ({ ...current, [key]: value }));
  }

  function updateKidney(side, dimension, value) {
    setResult(null);
    setError('');
    setInputs((current) => ({
      ...current,
      [side]: { ...current[side], [dimension]: value },
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setResult(null);

    if (inputs.morphology !== 'typical') {
      setError(
        'This classification is intended only for typical, bilateral diffuse ADPKD morphology. Atypical or unconfirmed morphology cannot be classified here.',
      );
      return;
    }

    try {
      const totalKidneyVolumeMl = calculateTotalKidneyVolume({
        source: inputs.source,
        measuredTkv: Number(inputs.measuredTkv),
        left: {
          length: Number(inputs.left.length),
          width: Number(inputs.left.width),
          depth: Number(inputs.left.depth),
        },
        right: {
          length: Number(inputs.right.length),
          width: Number(inputs.right.width),
          depth: Number(inputs.right.depth),
        },
      });

      setResult(
        classifyAdpkd({
          age: Number(inputs.age),
          heightCm: Number(inputs.heightCm),
          totalKidneyVolumeMl,
        }),
      );
    } catch (calculationError) {
      setError(calculationError.message);
    }
  }

  function resetForm() {
    setInputs(initialInputs);
    setResult(null);
    setError('');
  }

  const numberOfClasses = 5;

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="KPJHU home">
          <span className="brand-mark"><Icon name="kidney" /></span>
          <span className="brand-text">
            <strong>KPJHU</strong>
            <span>Kidney Health</span>
          </span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#calculator">Calculator</a>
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

            <form onSubmit={handleSubmit}>
              <div className="card">
                <div className="card-heading">
                  <span className="card-icon"><Icon name="plus" /></span>
                  <div><h3>Patient measurements</h3><p>Use values from the same imaging assessment.</p></div>
                </div>
                <div className="field-grid two-up">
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
                    label="Height"
                    unit="cm"
                    min="100"
                    max="250"
                    value={inputs.heightCm}
                    onChange={(event) => updateField('heightCm', event.target.value)}
                  />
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
                  <div><h3>Total kidney volume</h3><p>Choose the available measurement method.</p></div>
                </div>
                <div className="method-options">
                  <label className={`method-option ${inputs.source === 'measured' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="volume-method"
                      value="measured"
                      checked={inputs.source === 'measured'}
                      onChange={() => updateField('source', 'measured')}
                    />
                    <span><strong>Measured TKV</strong><small>Enter volume from imaging software</small></span>
                    <span className="radio-dot" />
                  </label>
                  <label className={`method-option ${inputs.source === 'ellipsoid' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="volume-method"
                      value="ellipsoid"
                      checked={inputs.source === 'ellipsoid'}
                      onChange={() => updateField('source', 'ellipsoid')}
                    />
                    <span><strong>Ellipsoid estimate</strong><small>Calculate from three dimensions per kidney</small></span>
                    <span className="radio-dot" />
                  </label>
                </div>

                {inputs.source === 'measured' ? (
                  <div className="measured-input">
                    <NumberField
                      label="Total kidney volume (TKV)"
                      unit="mL"
                      min="0.1"
                      max="50000"
                      value={inputs.measuredTkv}
                      onChange={(event) => updateField('measuredTkv', event.target.value)}
                    />
                    <p className="field-hint">
                      Enter the combined volume of both kidneys from the imaging report.
                    </p>
                  </div>
                ) : (
                  <div className="kidney-grid">
                    <KidneyDimensions side="Left" values={inputs.left} onChange={updateKidney} />
                    <KidneyDimensions side="Right" values={inputs.right} onChange={updateKidney} />
                    <p className="ellipsoid-note">
                      Each kidney is estimated separately, then the two volumes are added.
                    </p>
                  </div>
                )}
              </div>

              {error && <div className="error-message" role="alert">{error}</div>}
              <div className="form-actions">
                <button className="primary-button" type="submit">
                  Calculate classification <span aria-hidden="true">→</span>
                </button>
                <button className="reset-button" type="button" onClick={resetForm}>
                  Clear form
                </button>
              </div>
            </form>
          </div>

          <aside className="result-column" aria-live="polite">
            <div className={`result-card ${result ? 'has-result' : ''}`}>
              <div className="result-topline"><span>YOUR RESULT</span><span className="result-symbol">↗</span></div>
              {result ? (
                <>
                  <div className={`class-circle class-${result.className.toLowerCase()}`}>
                    <span>CLASS</span><strong>{result.className}</strong>
                  </div>
                  <h2>{classDescriptions[result.className]}</h2>
                  <p className="result-context">
                    Estimated height-adjusted TKV falls in the {result.className} range
                    for age {result.age}.
                  </p>
                  <div className="result-stats">
                    <div><span>Height-adjusted TKV</span><strong>{numberFormat.format(result.htTkv)} <small>mL/m</small></strong></div>
                    <div><span>Total kidney volume</span><strong>{numberFormat.format(result.totalKidneyVolumeMl)} <small>mL</small></strong></div>
                  </div>
                  <div className="class-scale" aria-label={`Classification 1A to 1E; result is ${result.className}`}>
                    {Array.from({ length: numberOfClasses }, (_, index) => {
                      const className = `1${String.fromCharCode(65 + index)}`;
                      return <span key={className} className={className === result.className ? 'active' : ''}>{className}</span>;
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
                  <p>Enter measurements and confirm typical imaging morphology to see an estimate.</p>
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
                <p className="equation">V = (π ÷ 6) × length × width × depth</p>
                <p className="formula-detail">Dimensions in cm produce a volume in mL. Apply to each kidney and add both volumes. Use a radiology-measured TKV when available.</p>
              </div>
            </article>
            <article className="formula-item">
              <span className="formula-number">02</span>
              <div>
                <h3>Adjust total volume for height</h3>
                <p className="equation">HtTKV = TKV ÷ height (m)</p>
                <p className="formula-detail">Convert height from centimeters to meters first: height (m) = height (cm) ÷ 100. Result is expressed in mL/m.</p>
              </div>
            </article>
            <article className="formula-item">
              <span className="formula-number">03</span>
              <div>
                <h3>Compare with age-specific limits</h3>
                <p className="equation">Limit = 150 × (1 + r)<sup>age</sup></p>
                <p className="formula-detail">Use r = 0.015, 0.03, 0.045, and 0.06 for the four boundaries. The resulting intervals map to classes 1A through 1E.</p>
              </div>
            </article>
            <div className="formula-example">
              <span className="example-tag">FORMULA REFERENCE</span>
              <p>Age boundaries correspond to estimated annual TKV growth rates of <strong>1.5%, 3.0%, 4.5%, and 6.0%</strong>.</p>
            </div>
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
              qualified clinician before any clinical use.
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
          </p>
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#top">
          <span className="brand-mark"><Icon name="kidney" /></span>
          <span className="brand-text"><strong>KPJHU</strong><span>Kidney Health</span></span>
        </a>
        <span>Independent educational tool · Not affiliated with the source research institution</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}

export default App;
