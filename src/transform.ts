import type { SearchHit, SubmissionResponse } from './api.js';

const rawStringValues = (value: unknown): string[] => {
    if (typeof value === 'string' || typeof value === 'number') return [String(value)];
    if (Array.isArray(value)) return value.flatMap(rawStringValues);
    return [];
};

const stringValues = (value: unknown): string[] => [...new Set(rawStringValues(value).filter(Boolean))];
const firstString = (value: unknown): string | null => stringValues(value)[0] ?? null;

const archiveUrls = (cik: string, accessionNumber: string, primaryDocument: string | null) => {
    const cikWithoutZeros = String(Number(cik));
    const accessionWithoutHyphens = accessionNumber.replaceAll('-', '');
    const filingIndexUrl = `https://www.sec.gov/Archives/edgar/data/${cikWithoutZeros}/${accessionWithoutHyphens}/`;
    return {
        filingIndexUrl,
        filingUrl: primaryDocument ? new URL(primaryDocument, filingIndexUrl).href : null,
    };
};

const TICKER_PATTERN = /^[A-Z][A-Z0-9.-]{0,9}$/;

const parseDisplayName = (value: unknown): { companyName: string | null; tickers: string[] } => {
    const displayName = firstString(value);
    if (!displayName) return { companyName: null, tickers: [] };
    const tickers: string[] = [];
    const companyName = displayName
        .replace(/\s+\(CIK\s+\d+\)\s*$/i, '')
        .replace(/\s*\(([A-Z][A-Z0-9.,\s-]{0,49})\)/g, (match, group: string) => {
            const parts = group.split(',').map((part) => part.trim());
            if (!parts.every((part) => TICKER_PATTERN.test(part) && part !== 'CIK')) return match;
            tickers.push(...parts);
            return '';
        })
        .trim();
    return { companyName: companyName || null, tickers: [...new Set(tickers)] };
};

export interface FilingItem {
    accessionNumber: string;
    cik: string;
    companyName: string | null;
    tickers: string[];
    formType: string | null;
    filedAt: string | null;
    periodEnding: string | null;
    items: string[];
    fileType: string | null;
    fileDescription: string | null;
    sicCode: string | null;
    filingIndexUrl: string;
    filingUrl: string | null;
    query: string;
    scrapedAt: string;
}

export const transformSearchHit = (hit: SearchHit, query: string, scrapedAt: string): FilingItem | null => {
    const { _source: source } = hit;
    const accessionNumber = firstString(source.adsh);
    const cik = firstString(source.ciks)?.replace(/^0+/, '') || null;
    if (!accessionNumber || !cik) return null;

    const documentSeparator = hit._id.indexOf(':');
    const primaryDocument = documentSeparator >= 0 ? hit._id.slice(documentSeparator + 1) : null;
    const { companyName, tickers } = parseDisplayName(source.display_names);
    const urls = archiveUrls(cik, accessionNumber, primaryDocument);
    return {
        accessionNumber,
        cik: cik.padStart(10, '0'),
        companyName,
        tickers,
        formType: firstString(source.form),
        filedAt: firstString(source.file_date),
        periodEnding: firstString(source.period_ending),
        items: stringValues(source.items),
        fileType: firstString(source.file_type),
        fileDescription: firstString(source.file_description),
        sicCode: firstString(source.sics),
        ...urls,
        query,
        scrapedAt,
    };
};

const recentValue = (recent: Record<string, unknown[]>, field: string, index: number): unknown =>
    recent[field]?.[index];

export const transformSubmission = (
    submission: SubmissionResponse,
    index: number,
    query: string,
    scrapedAt: string,
): FilingItem | null => {
    const { recent } = submission.filings;
    const accessionNumber = firstString(recentValue(recent, 'accessionNumber', index));
    const cik = submission.cik.replace(/^0+/, '') || submission.cik;
    if (!accessionNumber || !cik) return null;

    const primaryDocument = firstString(recentValue(recent, 'primaryDocument', index));
    const urls = archiveUrls(cik, accessionNumber, primaryDocument);
    return {
        accessionNumber,
        cik: cik.padStart(10, '0'),
        companyName: submission.name || null,
        tickers: stringValues(submission.tickers),
        formType: firstString(recentValue(recent, 'form', index)),
        filedAt: firstString(recentValue(recent, 'filingDate', index)),
        periodEnding: firstString(recentValue(recent, 'reportDate', index)),
        items: stringValues(recentValue(recent, 'items', index)),
        fileType: primaryDocument?.split('.').pop()?.toUpperCase() ?? null,
        fileDescription: firstString(recentValue(recent, 'primaryDocDescription', index)),
        sicCode: submission.sic || null,
        ...urls,
        query,
        scrapedAt,
    };
};
