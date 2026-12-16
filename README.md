# KPJHU ADPKD Imaging Classification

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

- Ellipsoid estimate for each kidney: `V = (π / 6) × length × width × depth`, with dimensions in cm and volume in mL.
- Total kidney volume: `TKV = left kidney volume + right kidney volume`.
- Height-adjusted total kidney volume: `HtTKV = TKV / height in meters`.
- Age-specific cutoffs: `150 × (1 + r)^age`, for annual growth rates `r = 0.015, 0.03, 0.045, 0.06`. Values below the first cutoff are 1A; each interval between successive cutoffs is 1B, 1C, or 1D; values at or above the fourth cutoff are 1E.

The calculator follows the published theoretical starting HtTKV of 150 mL/m and annual growth-rate boundaries. Its eligible age range is 15–80 years, matching the study cohort described in the original paper. Use a radiology-measured TKV where available; an ellipsoid result is an estimate.

## Clinical and licensing notes

This software is an educational prototype, not a medical device or clinical decision system. It does not store or transmit patient data. Clinical use requires review by qualified nephrology and radiology professionals, local validation, privacy/security review, and assessment of applicable regulatory requirements.

The linked reference calculator has its own end-user license terms, including restrictions on commercial use and copying its software. This project uses an independently authored interface and implementation based on the published research article; it does not copy Mayo's calculator, layout, or branding and is not affiliated with Mayo Clinic. Obtain appropriate legal and regulatory review before any commercial or clinical deployment.

## Research reference

Irazabal MV, et al. Imaging classification of autosomal dominant polycystic kidney disease: a simple model for selecting patients for clinical trials. *Journal of the American Society of Nephrology*. 2015;26(1):160–172. doi: [10.1681/ASN.2013101138](https://doi.org/10.1681/ASN.2013101138).
