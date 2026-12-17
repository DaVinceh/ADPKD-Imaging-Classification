# KPJU ADPKD Imaging Classification

An independent React/Vite educational calculator for estimating height-adjusted total kidney volume (HtTKV) and the 1A–1E imaging subclasses described in published ADPKD research.

## Run locally

```bash
npm install
npm run dev
```

## Validate and build

```bash
npm test
npm run build
```

## Deploy to Vercel

Import this repository into Vercel. Vercel detects Vite automatically; use:

- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

## Calculation method

- Ellipsoid estimate: average the sagittal and coronal lengths, then calculate `V (mL) = (π / 6) × ((sagittal + coronal) / 2) × width × depth / 1000`. All four dimensions are entered in mm; dividing mm³ by 1000 converts to mL.
- Total kidney volume: `TKV = left kidney volume + right kidney volume`.
- Height-adjusted total kidney volume: `HtTKV = TKV / height in meters`.
- The MRI/CT ellipsoid menu accepts the eight kidney dimensions and updates the right, left, and total kidney volumes live. It does not show a classification.
- The prior measured / stereology menu offers two classification paths: reuse TKV calculated from the MRI/CT dimensions, or enter a TKV previously measured by stereology. Both paths use patient age, height, and morphology to calculate HtTKV and classification.
- Age-specific cutoffs: `150 × (1 + r)^age`, for annual growth rates `r = 0.015, 0.03, 0.045, 0.06`. Values below the first cutoff are 1A; each interval between successive cutoffs is 1B, 1C, or 1D; values at or above the fourth cutoff are 1E.
- Current eGFR uses the 2021 CKD-EPI creatinine equation: `142 × min(Scr/κ, 1)^α × max(Scr/κ, 1)^−1.2 × 0.9938^Age × 1.012 (if female)`. Scr is IDMS-standardized serum creatinine in mg/dL; female `κ=0.7, α=−0.241`; male `κ=0.9, α=−0.302`.
- Illustrative future eGFR is calculated as `current eGFR + class/sex annual slope × years`. Published cohort slopes (mL/min/1.73m²/year), male/female: 1A `−0.23/0.03`, 1B `−1.33/−1.13`, 1C `−2.63/−2.43`, 1D `−3.48/−3.29`, 1E `−4.78/−4.58`. These are reference-cohort averages (age 44 and eGFR 75), not individualized predictions.

The calculator follows the published theoretical starting HtTKV of 150 mL/m and annual growth-rate boundaries. Its eligible age range is 15–80 years, matching the study cohort described in the original paper. Use a radiology-measured TKV where available; an ellipsoid result is an estimate.

## Example data

The calculator includes buttons to load sample data. The following synthetic examples can also be entered manually:

### MRI/CT ellipsoid TKV

| Input | Right kidney | Left kidney |
| --- | ---: | ---: |
| Sagittal length | 140 mm | 132 mm |
| Coronal length | 142 mm | 135 mm |
| Width | 80 mm | 78 mm |
| Depth | 75 mm | 73 mm |

Expected rounded MRI/CT results: right volume `443.0 mL`, left volume `398.0 mL`, TKV `841.0 mL`.

### Prior measured / stereology option

For the kidney-volume-calculator path, use the same MRI/CT dimensions as above, switch to “Prior measured / stereology,” and enter age `50 years`, height `1.70 m`, and morphology `typical`. TKV is reused automatically as `841.0 mL`; expected HtTKV is `494.7 mL/m`, class `1B`.

For the stereology path, choose “ADPKD Classification if Kidney Volume previously calculated by Stereology” and enter TKV `1,000 mL`, age `50 years`, height `1.70 m`, and morphology `typical`. Expected HtTKV is `588.2 mL/m`, class `1B`.

### Current and illustrative future eGFR

Serum creatinine `1.2 mg/dL`; age and class are filled from the ADPKD classification above; sex `male`; projection `5 years`. With age `50 years` and class `1C`, expected current eGFR is `73.7 mL/min/1.73m²`; illustrative future eGFR is `60.5 mL/min/1.73m²`.

## Clinical and licensing notes

This software is an educational prototype, not a medical device or clinical decision system. It does not store or transmit patient data. Clinical use requires review by qualified nephrology and radiology professionals, local validation, privacy/security review, and assessment of applicable regulatory requirements.

The linked reference calculator has its own end-user license terms, including restrictions on commercial use and copying its software. This project uses an independently authored interface and implementation based on the published research article; it does not copy Mayo's calculator, layout, or branding and is not affiliated with Mayo Clinic. Obtain appropriate legal and regulatory review before any commercial or clinical deployment.

## Research reference

Irazabal MV, et al. Imaging classification of autosomal dominant polycystic kidney disease: a simple model for selecting patients for clinical trials. *Journal of the American Society of Nephrology*. 2015;26(1):160–172. doi: [10.1681/ASN.2013101138](https://doi.org/10.1681/ASN.2013101138).

Current eGFR method: National Kidney Foundation, [CKD-EPI Creatinine Equation (2021)](https://www.kidney.org/ckd-epi-creatinine-equation-2021).
