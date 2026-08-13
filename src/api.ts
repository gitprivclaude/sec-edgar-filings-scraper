import { setTimeout as sleep } from 'node:timers/promises';

const MAX_RETRIES = 3;
const REQUEST_DELAY_MS = 150;

export interface SearchHit {
    _id: string;
    _source: Record<string, unknown>;
}

export interface SearchResponse {
    hits: {
        total: { value: number };
        hits: SearchHit[];
    };
}

export interface CompanyTicker {
    cik_str: number;
    ticker: string;
    title: string;
}

export interface SubmissionResponse {
    cik: string;
    name: string;
    tickers?: string[];
    sic?: string;
    filings: {
        recent: Record<string, unknown[]>;
    };
}

export class SecClient {
    private lastRequestAt = 0;

    public constructor(private readonly userAgent: string) {}

    private async getJson<T>(url: URL): Promise<T> {
        const waitTime = Math.max(0, REQUEST_DELAY_MS - (Date.now() - this.lastRequestAt));
        if (waitTime) await sleep(waitTime);

        for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
            this.lastRequestAt = Date.now();
            let response: Response;
            try {
                response = await fetch(url, {
                    headers: {
                        'user-agent': this.userAgent,
                        accept: 'application/json',
                        'accept-encoding': 'gzip, deflate',
                    },
                    signal: AbortSignal.timeout(30_000),
                });
            } catch (error) {
                if (attempt === MAX_RETRIES) {
                    throw new Error(`SEC request failed after ${MAX_RETRIES + 1} attempts: ${String(error)}`);
                }
                await sleep(2 ** attempt * 1_000);
                continue;
            }

            if (response.ok) return (await response.json()) as T;

            if (response.status !== 429 && response.status < 500) {
                const detail = (await response.text()).slice(0, 500) || response.statusText;
                throw new Error(
                    `SEC rejected ${url.hostname} with HTTP ${response.status}: ${detail}. Check the ticker, CIK, dates, and User-Agent contact.`,
                );
            }

            if (attempt === MAX_RETRIES) {
                throw new Error(
                    `SEC remained unavailable after ${MAX_RETRIES + 1} attempts (HTTP ${response.status}).`,
                );
            }
            await response.body?.cancel();
            await sleep(2 ** attempt * 1_000);
        }

        throw new Error('SEC request ended unexpectedly.');
    }

    public async searchFilings(
        query: string,
        forms: string[],
        startDate: string | undefined,
        endDate: string | undefined,
        offset: number,
    ): Promise<SearchResponse> {
        const url = new URL('https://efts.sec.gov/LATEST/search-index');
        url.searchParams.set('q', query);
        if (forms.length) url.searchParams.set('forms', forms.join(','));
        if (startDate || endDate) {
            url.searchParams.set('dateRange', 'custom');
            if (startDate) url.searchParams.set('startdt', startDate);
            if (endDate) url.searchParams.set('enddt', endDate);
        }
        url.searchParams.set('from', String(offset));
        return this.getJson<SearchResponse>(url);
    }

    public async getSubmission(cik: string): Promise<SubmissionResponse> {
        return this.getJson<SubmissionResponse>(
            new URL(`https://data.sec.gov/submissions/CIK${cik.padStart(10, '0')}.json`),
        );
    }

    public async getTickerMap(): Promise<Map<string, CompanyTicker>> {
        const data = await this.getJson<Record<string, CompanyTicker>>(
            new URL('https://www.sec.gov/files/company_tickers.json'),
        );
        return new Map(Object.values(data).map((company) => [company.ticker.toUpperCase(), company]));
    }
}
