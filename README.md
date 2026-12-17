# Darby Desk — Materials & Compounds

Open `index.html` directly in a desktop browser. This standalone property screen starts with synthetic measurements for eight inert samples. Change the limits, inspect the frontier and download a JSON record. There are no downloads at startup, accounts, external libraries, remote calls or persistent stores. Reloading resets the session.

## Input

Select **Import data** and paste a table or open a UTF-8 file. Choose **Use this table**. Use CSV or TSV with six headers in any order, up to 500 samples and 1 MB. Here is a synthetic example.

```csv
id,material,density_kg_m3,modulus_gpa,cost_per_kg,source
P1,Panel A,875,12,18,Example A
P2,Panel B,900,14,,Example B
```

Use distinct case-sensitive IDs. Surround fields containing commas or line breaks with double quotes and double any interior quote. Leading and trailing spaces are trimmed. Provide positive measurements in the stated units and a consistent currency. Leave unknowns blank. A source is a user-supplied reference. Verify it separately.

## Interpretation

Known violations of inclusive limits yield **Outside**. Otherwise, missing values or sources yield **Incomplete**. Only eligible rows enter the pairwise Pareto comparison. A sample leaves the frontier if a competitor has equal or lower cost and density, equal or higher modulus and at least one strict improvement. Ties remain. The shaded area omits cost. Overlapping markers and axis rounding can obscure differences, so consult the table for exact inputs.

This preliminary screen assumes comparable test conditions and ignores uncertainty. Export includes every row, reasons and thresholds regardless of table filtering. Protect the file as you would the source measurements. Keep the original table for reimport.

## Development

`screening.js` parses and evaluates the table. `display.js` redraws the report and SVG in memory after a change. Run `node --test screening.test.js` with Node 20 or later. No package installation is needed.
