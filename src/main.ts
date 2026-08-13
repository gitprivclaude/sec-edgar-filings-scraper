import { setTimeout as sleep } from 'node:timers/promises';

import { Actor, log } from 'apify';

import { SecClient } from './api.js';
import { inDateRange, type Input, type ValidatedInput, validateInput } from './input.js';
import { type FilingItem, transformSearchHit, transformSubmission } from './transform.js';

const pushBatch = async (items: FilingItem[]): Promise<boolean> => {
    if (!items.length) return false;
    await Actor.pushData(items);
    const chargeResult = await Actor.charge({ eventName: 'result-item', count: items.length });
    if (chargeResult.eventChargeLimitReached) log.info('Charge limit reached, exiting gracefully.');
    return chargeResult.eventChargeLimitReached;
};

const runFullTextSearch = async (client: SecClient, input: ValidatedInput): Promise<number> => {
    let offset = 0;
    let itemCount = 0;
    while (itemCount < input.maxItems) {
        log.info(`Requesting SEC full-text results from offset ${offset}.`);
        const response = await client.searchFilings(
            input.searchQuery,
            input.forms,
            input.startDate,
            input.endDate,
            offset,
        );
        const scrapedAt = new Date().toISOString();
        const items = response.hits.hits
            .map((hit) => transformSearchHit(hit, input.searchQuery, scrapedAt))
            .filter((item) => item !== null)
            .slice(0, input.maxItems - itemCount);

        if (!items.length) break;
        const limitReached = await pushBatch(items);
        itemCount += items.length;
        if (limitReached) break;

        offset += response.hits.hits.length;
        if (!response.hits.hits.length || offset >= response.hits.total.value) break;
    }
    return itemCount;
};

const resolveCiks = async (client: SecClient, companies: string[]): Promise<{ query: string; cik: string }[]> => {
    const needsTickerMap = companies.some((company) => !/^\d+$/.test(company));
    const tickerMap = needsTickerMap ? await client.getTickerMap() : new Map();
    const resolved: { query: string; cik: string }[] = [];

    for (const company of companies) {
        if (/^\d+$/.test(company)) {
            resolved.push({ query: company, cik: company.padStart(10, '0') });
            continue;
        }
        const match = tickerMap.get(company);
        if (!match) {
            log.warning(`Skipping unknown SEC ticker: ${company}`);
            continue;
        }
        resolved.push({ query: company, cik: String(match.cik_str).padStart(10, '0') });
    }
    const unique = resolved.filter(
        (entry, index, entries) => entries.findIndex((other) => other.cik === entry.cik) === index,
    );
    if (!unique.length) throw new Error('None of the supplied company tickers or CIKs could be resolved.');
    return unique;
};

const runCompanySearch = async (client: SecClient, input: ValidatedInput): Promise<number> => {
    const companies = await resolveCiks(client, input.companies);
    let itemCount = 0;
    for (const company of companies) {
        if (itemCount >= input.maxItems) break;
        try {
            const submission = await client.getSubmission(company.cik);
            const forms = submission.filings.recent.form ?? [];
            const scrapedAt = new Date().toISOString();
            const items: FilingItem[] = [];
            for (let index = 0; index < forms.length && itemCount + items.length < input.maxItems; index++) {
                const item = transformSubmission(submission, index, company.query, scrapedAt);
                if (!item) continue;
                if (input.forms.length && (!item.formType || !input.forms.includes(item.formType.toUpperCase())))
                    continue;
                if (!inDateRange(item.filedAt, input.startDate, input.endDate)) continue;
                items.push(item);
            }
            if (await pushBatch(items)) return itemCount + items.length;
            itemCount += items.length;
        } catch (error) {
            log.warning(`Skipping ${company.query}: ${error instanceof Error ? error.message : String(error)}`);
        }
    }
    return itemCount;
};

await Actor.init();

Actor.on('aborting', async () => {
    await sleep(1_000);
    await Actor.exit();
});

try {
    const input = validateInput((await Actor.getInput<Input>()) ?? {});
    const startCharge = await Actor.charge({ eventName: 'actor-start' });
    if (startCharge.eventChargeLimitReached) {
        log.info('Charge limit reached before the search started.');
        await Actor.exit();
    }

    const client = new SecClient(input.userAgent);
    const itemCount = input.companies.length
        ? await runCompanySearch(client, input)
        : await runFullTextSearch(client, input);
    log.info(`Saved ${itemCount} SEC filings.`);
    await Actor.exit();
} catch (error) {
    log.exception(error as Error, 'SEC EDGAR filings scraper failed.');
    await Actor.exit({ exitCode: 1 });
}
