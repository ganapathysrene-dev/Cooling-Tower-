# Cooling tower performance dashboard

A single-file web app for cooling tower thermal calculations, based on the Merkel method in ASHRAE Handbook, HVAC Systems and Equipment (2024), Chapter 40. It runs in a modern browser with no installation and no external libraries.

Live version: https://ganapathysrene-dev.github.io/Cooling-Tower-/

## What it calculates

- **Merkel tab:** required KaV/L by Chebyshev four-point integration, cold and hot water temperatures, minimum enthalpy driving force, heat rejection in kW, TR (rejected heat) and CT tons, and the demand and supply curves against L/G. Water flow can be entered directly or calculated from the heat to reject, and L/G can be entered directly or calculated from the tower air flow. A table lists the required KaV/L, dry-air flow and air volume at each L/G up to the maximum feasible L/G.
- **Approach vs WB tab:** approach and cold water temperature at any wet-bulb, heat load and water flow; approach against wet-bulb with a data table and CSV export; manufacturer-style performance curves at 90/100/110% flow or 80/100/120% load.
- **Tower selection tab:** suggests a Bell Cooling Towers BCTI model (CTI series, data sheet BCTI05, Nov 2025) for the duty on the Merkel tab. Each model's fill characteristic is back-calculated from its catalogue rating at 100/90/83 °F; the tab shows the predicted cold water temperature and margin for every model near the duty, the full catalogue data for the suggested model, and a CSV export. Only models at 50 to 120% of rated flow are offered (this dashboard's own limit), the pick is repeated across ASHRAE's fill exponent range, and duties outside CTI certification limits are flagged. Confirm the choice with Bell's certified selection.
- **Water balance tab:** evaporation from a psychrometric mass and energy balance (entering dry-bulb and wet-bulb, saturated leaving air), drift as a percentage of circulating flow, blowdown = evaporation ÷ (cycles − 1) − drift, and total make-up. The reference Excel sheet's fixed 80% evaporation is shown for comparison.
- **Fan laws tab:** airflow, fan power and cold water temperature against fan speed, at any wet-bulb, heat load and water flow.
- **Chiller + fan tab:** the fan speed and condenser water temperature with the lowest chiller plus fan input. It uses the chiller table entered for each project (load against entering condenser water temperature, in kW, kW/TR or COP) and gives no result without one, or when the table works out at a COP outside 2 to 20. The table can be typed, pasted, or imported from .xlsx or .csv: a preview shows the basis, units and orientation to confirm, and the import can be undone. A blank Excel template can be downloaded from the tab. A best point held by the edge of the table is flagged. It never extrapolates the table or goes below the minimum condenser water temperature entered.
- **Glossary tab:** definitions of every term. The same entries open in place from the i button beside each field.

## Using it

Open the live version, or open `index.html` in a browser. Each input and result has its own unit selector, and the All units switch sets every field to SI or IP at once. Calculations always run in SI, so changing units never changes a value. Export to PDF prints all tabs. Duty report makes a one-page sheet in SI and IP.

Inputs are kept between visits, and named projects can be saved. Both are stored only in the browser on that device; clearing site data deletes them.

On the live version, `manifest.webmanifest` lets you add the dashboard to a phone's home screen, and `sw.js` caches it after the first visit so it keeps working offline.

## Method and assumptions

- Counterflow tower. Entering-air enthalpy is taken as the saturated enthalpy at the entering wet-bulb.
- Saturation pressure by Hyland–Wexler. Site pressure from altitude by the standard atmosphere.
- Fill characteristic KaV/L = C·(L/G)^−m, with C fitted through the design point. The fill exponent m defaults to 0.6, the value ASHRAE Ch. 40 considers accurate enough within its test range (reported range 0.35 to 1.1, average 0.55 to 0.65); replace it with the fill or tower supplier's value.
- Off-design results on the Approach tab assume the fan runs at full speed, so L/G scales with water flow. On the Fan laws and Chiller + fan tabs air mass flow scales with fan speed.
- Heat rejection = circulating flow (L/s) × 4.18 kJ/L·K × range, 4.18 kJ/L·K being the reference sheet's constant.

## Limitations

Results are estimates for study and preliminary sizing, not certified selections. Check them against CTI-certified manufacturer data before specifying equipment.

## Files

- `index.html`: the dashboard
- `manifest.webmanifest`: name, colours and icon for adding to the home screen
- `sw.js`: service worker that caches the page for offline use

## ChillerLab

`chillerlab/` holds ChillerLab 2.1, a chiller plant energy tool with this dashboard built in. It predicts annual kWh, peak kW, water and cost for several cases side by side. See `chillerlab/README.md`.

## Publishing an update

Replace `index.html`, then change `CACHE_VERSION` in `sw.js` (for example from `cooling-tower-v17` to `cooling-tower-v18`) and the version line in the page footer. Without that change, phones that already installed the app keep showing the old copy.

## Author

Prepared by S. Ganapathy Srenevasan ([LinkedIn](https://www.linkedin.com/in/ganapathysre)).
