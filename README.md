# Catalog Feed Check

Check a US retail CSV or TSV before submitting it to Google Merchant Center or Pinterest. Open the site, select a file and download a list of records to fix. The file is read in browser memory. The included server only serves static assets, accepts GET and HEAD and has no upload endpoint. There is no database, third-party script, API key or subscription.

## Host it

Deploy this repository as a single Railway service. Railway reads the Dockerfile and exposes the service on PORT (8080 by default). Generate a public domain on the service port if your workspace has none. The health endpoint is /health. Each visitor works on an independent local file. Hosting is billed to your Railway workspace.

To run locally, install Node 22 or later and run `npm start`. Open http://localhost:8080. Run `npm test` for unit tests. No package install is needed.

## Prepare the data

Use the sample download for a deliberately imperfect example. Select a CSV or tab-separated file with a header and up to 10,000 items, 120 columns and 5 MB. The required headers are id, title, description, price, availability, link and image_link. Use 27.00 USD format. Add item_group_id, color, size and sale_price to check variants. Matching is case-insensitive on headers. Record numbers count nonempty records including the header.

The report flags duplicate IDs, blank values, invalid URLs, shared variant destinations, malformed US prices, invalid sale-price comparisons and unexpected stock labels. It never visits URLs or validates real inventory, image sizes, category-specific rules or final merchant eligibility. Verify those separately.

## Automate a local check

Run `node check.mjs public/sample.csv` for JSON or `node check.mjs public/sample.csv --csv > fixes.csv` for a worksheet-friendly issue list. Exit 0 means no blocking findings, 1 means at least one row needs a fix, 2 means unreadable input. A review flag alone does not block the file. Example automation for your own export process

```sh
node check.mjs store.csv > findings.json && ./publish-approved-feed
```

Replace the final command with your own publishing step. No external requests are made by the checker. The offline CLI and the browser use the same validation module.

## Support

Open an issue with a fictional example. Never attach a private catalog. Flygon LC may receive a portion of eligible Railway usage when you deploy the marketplace template. The MIT license covers this repository only.
