## What does SEC EDGAR Filings Scraper do?

> **Unofficial and independent:** This Actor is not affiliated with, sponsored by, or endorsed by the U.S. Securities and Exchange Commission.

**SEC EDGAR Filings Scraper** searches the official [SEC EDGAR](https://www.sec.gov/edgar/search/) database and exports structured filing metadata. Find filings by full-text phrase, form type, date range, ticker, or CIK without managing authentication, pagination, or SEC archive URLs yourself.

Run it manually, schedule recurring searches on Apify, call it through the API, or connect its dataset to tools such as Make, Zapier, Google Drive, and webhooks. The Actor uses public SEC endpoints, observes SEC fair-access limits, and does not require a proxy or API key.

## Why use SEC EDGAR Filings Scraper?

- Monitor 8-K, 10-K, 10-Q, S-1, and other filing types.
- Research mentions of products, risks, industries, or technologies across filing contents.
- Track recent filings for a list of public companies.
- Export consistent filing links and metadata instead of processing SEC response formats.
- Feed filing records into dashboards, alerts, spreadsheets, or data pipelines.

## Ready-to-run examples

- [Track SEC 8-K filings mentioning AI](https://apify.com/grilled_gorge/sec-edgar-filings-scraper/examples/track-8k-filings-artificial-intelligence)
- [Get 10-K annual reports by ticker](https://apify.com/grilled_gorge/sec-edgar-filings-scraper/examples/get-10k-annual-reports-by-ticker)
- [Monitor new S-1 IPO filings on SEC EDGAR](https://apify.com/grilled_gorge/sec-edgar-filings-scraper/examples/monitor-s1-ipo-filings)

Each example opens with a working configuration that you can copy and adjust.

## How to use SEC EDGAR Filings Scraper

1. Open the Actor and select **Try for free**.
2. Keep the default full-text search or enter your own phrase.
3. Optionally select form types and a filing-date range.
4. To use company mode, add ticker symbols or CIKs under **Companies**. Company mode takes precedence over full-text search.
5. Set the maximum number of filings and start the run.
6. Open the Dataset tab to preview or export the results.

## Input

| Field              | Description                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `searchQuery`      | Full-text phrase used when `companies` is empty.                                             |
| `forms`            | SEC form types to include; empty means all forms.                                            |
| `startDate`        | Optional first filing date in `YYYY-MM-DD` format.                                           |
| `endDate`          | Optional last filing date in `YYYY-MM-DD` format.                                            |
| `companies`        | Ticker symbols or CIKs for company mode.                                                     |
| `userAgentContact` | Optional organization and contact for the declared SEC User-Agent. Stored as a secret input. |
| `maxItems`         | Maximum number of dataset records, from 1 to 10,000.                                         |

Example company-mode input:

```json
{
    "searchQuery": "",
    "forms": ["10-K"],
    "companies": ["AAPL"],
    "maxItems": 5
}
```

## Output

Each dataset item represents one filing or one matching filing document. This example came from a live full-text search against SEC EDGAR:

```json
{
    "accessionNumber": "0001683168-20-000837",
    "cik": "0000790526",
    "companyName": "RadNet, Inc.",
    "tickers": ["RDNT"],
    "formType": "8-K",
    "filedAt": "2020-03-16",
    "periodEnding": "2020-03-13",
    "items": ["8.01", "9.01"],
    "fileType": "EX-99.1",
    "fileDescription": "TRANSCRIPT OF CONFERENCE CALL",
    "sicCode": "8071",
    "filingIndexUrl": "https://www.sec.gov/Archives/edgar/data/790526/000168316820000837/",
    "filingUrl": "https://www.sec.gov/Archives/edgar/data/790526/000168316820000837/radnet_8k-ex9901.htm",
    "query": "artificial intelligence",
    "scrapedAt": "2026-07-18T08:55:40.181Z"
}
```

You can download the dataset in various formats such as JSON, HTML, CSV, or Excel.

## Data table

| Field                                 | Meaning                                            |
| ------------------------------------- | -------------------------------------------------- |
| `accessionNumber`                     | SEC accession number.                              |
| `cik`                                 | Ten-digit Central Index Key.                       |
| `companyName`, `tickers`              | Filer identity and available ticker symbols.       |
| `formType`, `filedAt`, `periodEnding` | Filing classification and dates.                   |
| `items`                               | Reported item codes, commonly used by 8-K filings. |
| `fileType`, `fileDescription`         | Matching document metadata when available.         |
| `sicCode`                             | Standard Industrial Classification code.           |
| `filingIndexUrl`, `filingUrl`         | Direct links into the official SEC archive.        |
| `query`, `scrapedAt`                  | Source criterion and collection timestamp.         |

## How to use SEC EDGAR Filings Scraper with AI agents (MCP)

The [Apify MCP server](https://mcp.apify.com/) exposes this Actor as a callable tool for any Model Context Protocol client, such as Claude, Claude Code, Cursor, or VS Code. The client reads the Actor's input schema, builds the input JSON itself, starts the run, and receives a preview of the resulting dataset together with the dataset ID, which it can page through for the full result set.

Add the Actor as a tool in Claude Code. OAuth is the recommended way to authenticate because no API token ever touches your config files:

```bash
claude mcp add --transport http apify "https://mcp.apify.com?tools=grilled_gorge/sec-edgar-filings-scraper"
```

On first use, run `/mcp` in Claude Code and complete the browser sign-in to Apify.

If your client cannot use OAuth (for example in headless or CI setups), authenticate with an API token header instead. Clients such as Claude Code accept this JSON shape; check your client's documentation for its exact format and config location:

```json
{
    "mcpServers": {
        "apify": {
            "type": "http",
            "url": "https://mcp.apify.com?tools=grilled_gorge/sec-edgar-filings-scraper",
            "headers": {
                "Authorization": "Bearer <APIFY_TOKEN>"
            }
        }
    }
}
```

Replace `<APIFY_TOKEN>` with an Apify API token from **Settings → API & Integrations**. Treat the token like a password: create a separate token for MCP use, and never commit it to git, paste it into chats, or show it in screenshots. Keep the `tools` parameter so the agent can only reach this single Actor (least privilege); remove it only if you deliberately want Apify's broader default tool set, which can change over time.

Prompts that work well once the tool is connected:

- "Which 8-K filings from this week mention artificial intelligence? Return 25 results."
- "Get NVIDIA's most recent SEC filings of any form type."
- "List Apple's 10-K filings since 2023 by CIK 0000320193."

Ask the agent for a small `maxItems` value. Every saved filing is a billed result item, and short result lists keep the agent's context usable.

## How much does it cost to search SEC EDGAR filings?

The Actor uses lightweight official API requests and no paid proxies. Pricing is pay-per-event: one start event plus one result event for each saved filing. Check the Pricing tab before starting a run; limiting `maxItems` gives you direct control over the maximum result charges.

## Tips and advanced options

- Use quoted phrases for precise full-text searches.
- Combine a focused phrase with specific forms and dates to reduce irrelevant matches.
- Use ticker symbols for convenience or CIKs for unambiguous company selection.
- For recurring monitoring, schedule the Actor and use a narrow date range.
- Supply a business contact in `userAgentContact` when your organization requires its own SEC request identity. Apify stores it encrypted, but the Actor sends it to SEC systems as part of the `User-Agent` header by design — use only a business address you intend to disclose, never private or third-party contact data.

## FAQ, disclaimers, and support

### Does this Actor need SEC credentials?

No. It reads public SEC EDGAR endpoints that do not require authentication.

### Why can a full-text result point to an exhibit?

SEC full-text search matches filing contents and attachments. `filingUrl` therefore identifies the matching document, while `filingIndexUrl` identifies its filing archive directory.

### Are all historical company filings returned?

Company mode uses the SEC submissions endpoint's recent-filings collection. Use full-text mode for broader document discovery.

Public filing data can contain errors or later amendments and is not investment, legal, or accounting advice. Respect applicable laws and SEC policies when using or redistributing results. For bugs, feature requests, or custom solutions, use the Actor's Issues tab.
