export interface Input {
    searchQuery?: string;
    forms?: string[];
    startDate?: string;
    endDate?: string;
    companies?: string[];
    userAgentContact?: string;
    maxItems?: number;
}

export interface ValidatedInput {
    searchQuery: string;
    forms: string[];
    startDate?: string;
    endDate?: string;
    companies: string[];
    userAgent: string;
    maxItems: number;
}

const cleanStrings = (values: unknown): string[] => {
    if (!Array.isArray(values)) return [];
    return [
        ...new Set(
            values
                .filter((value): value is string => typeof value === 'string')
                .map((value) => value.trim())
                .filter(Boolean),
        ),
    ];
};

const validDate = (value: string): boolean => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};

export const validateInput = (input: Input): ValidatedInput => {
    const companies = [...new Set(cleanStrings(input.companies).map((value) => value.toUpperCase()))];
    if (companies.some((value) => !/^(?:\d{1,10}|[A-Z][A-Z0-9.-]{0,14})$/.test(value))) {
        throw new Error('Each company must be a ticker symbol or a CIK containing at most ten digits.');
    }

    const searchQuery = input.searchQuery?.trim() ?? '';
    if (!companies.length && !searchQuery) {
        throw new Error(
            'Missing input: set "searchQuery" to a phrase for full-text search (for example "artificial intelligence"), ' +
                'or set "companies" to one or more ticker symbols or CIKs (for example ["NVDA"]) to fetch their recent filings.',
        );
    }
    if (searchQuery.length > 500) throw new Error('searchQuery must be at most 500 characters.');

    const forms = [...new Set(cleanStrings(input.forms).map((value) => value.toUpperCase()))];
    if (forms.some((value) => !/^[A-Z0-9][A-Z0-9 /-]{0,19}$/.test(value))) {
        throw new Error('SEC form types may contain letters, numbers, spaces, hyphens, and slashes only.');
    }

    const startDate = input.startDate?.trim() || undefined;
    const endDate = input.endDate?.trim() || undefined;
    if ((startDate && !validDate(startDate)) || (endDate && !validDate(endDate))) {
        throw new Error('Dates must use the YYYY-MM-DD format and represent real calendar dates.');
    }
    if (startDate && endDate && startDate > endDate) throw new Error('startDate cannot be later than endDate.');

    const maxItems = input.maxItems ?? 100;
    if (!Number.isInteger(maxItems) || maxItems < 1 || maxItems > 10_000) {
        throw new Error('maxItems must be an integer between 1 and 10000.');
    }

    const contact = input.userAgentContact?.trim();
    if (contact && (contact.length > 200 || [...contact].some((character) => character.charCodeAt(0) < 32))) {
        throw new Error('userAgentContact must be at most 200 characters and cannot contain control characters.');
    }
    const userAgent = contact
        ? `apify-actor-sec-edgar-filings-scraper ${contact}`
        : 'apify-actor-sec-edgar-filings-scraper (via apify.com)';

    return { searchQuery, forms, startDate, endDate, companies, userAgent, maxItems };
};

export const inDateRange = (date: string | null, startDate?: string, endDate?: string): boolean => {
    if (!date) return !startDate && !endDate;
    return (!startDate || date >= startDate) && (!endDate || date <= endDate);
};
