import { describe, expect, it } from 'vitest';

import { inDateRange, validateInput } from '../src/input.js';

describe('validateInput', () => {
    it('applies defaults for a plain full-text search', () => {
        expect(validateInput({ searchQuery: 'artificial intelligence' })).toEqual({
            searchQuery: 'artificial intelligence',
            forms: [],
            startDate: undefined,
            endDate: undefined,
            companies: [],
            userAgent: 'apify-actor-sec-edgar-filings-scraper (via apify.com)',
            maxItems: 100,
        });
    });

    it('uppercases tickers and forms and deduplicates them', () => {
        const result = validateInput({ companies: [' aapl ', 'AAPL', '320193'], forms: ['10-k', '10-K'] });
        expect(result.companies).toEqual(['AAPL', '320193']);
        expect(result.forms).toEqual(['10-K']);
    });

    it('rejects an input without query or companies', () => {
        expect(() => validateInput({})).toThrow('Missing input');
        expect(() => validateInput({ searchQuery: '   ' })).toThrow('Missing input');
    });

    it.each([['12345678901'], ['1BAD'], ['WAY-TOO-LONG-TICKER'], ['ÄHM']])('rejects invalid company %s', (company) => {
        expect(() => validateInput({ companies: [company] })).toThrow('ticker symbol or a CIK');
    });

    it('rejects searchQuery longer than 500 characters', () => {
        expect(() => validateInput({ searchQuery: 'x'.repeat(501) })).toThrow('at most 500 characters');
    });

    it.each([['-8K'], ['FORM_TYPE'], ['A'.repeat(21)]])('rejects malformed form type %s', (form) => {
        expect(() => validateInput({ searchQuery: 'ai', forms: [form] })).toThrow('SEC form types');
    });

    it.each([['2026-02-30'], ['2026-13-01'], ['20260101'], ['01-01-2026']])('rejects invalid date %s', (date) => {
        expect(() => validateInput({ searchQuery: 'ai', startDate: date })).toThrow('YYYY-MM-DD');
    });

    it('rejects a start date after the end date', () => {
        expect(() => validateInput({ searchQuery: 'ai', startDate: '2026-02-01', endDate: '2026-01-01' })).toThrow(
            'startDate cannot be later',
        );
    });

    it('accepts a leap-day date range', () => {
        const result = validateInput({ searchQuery: 'ai', startDate: '2024-02-29', endDate: '2024-03-01' });
        expect(result.startDate).toBe('2024-02-29');
    });

    it.each([0, 10_001, 2.5])('rejects invalid maxItems %p', (maxItems) => {
        expect(() => validateInput({ searchQuery: 'ai', maxItems })).toThrow('between 1 and 10000');
    });

    it('builds the SEC User-Agent from the optional contact', () => {
        expect(validateInput({ searchQuery: 'ai', userAgentContact: ' ACME info@example.com ' }).userAgent).toBe(
            'apify-actor-sec-edgar-filings-scraper ACME info@example.com',
        );
    });

    it('rejects oversized or control-character contacts', () => {
        expect(() => validateInput({ searchQuery: 'ai', userAgentContact: 'x'.repeat(201) })).toThrow(
            'userAgentContact',
        );
        expect(() => validateInput({ searchQuery: 'ai', userAgentContact: 'a\tb' })).toThrow('userAgentContact');
    });
});

describe('inDateRange', () => {
    it('keeps undated filings only when no range is set', () => {
        expect(inDateRange(null)).toBe(true);
        expect(inDateRange(null, '2026-01-01')).toBe(false);
    });

    it('treats the range as inclusive', () => {
        expect(inDateRange('2026-01-01', '2026-01-01', '2026-01-31')).toBe(true);
        expect(inDateRange('2026-01-31', '2026-01-01', '2026-01-31')).toBe(true);
        expect(inDateRange('2026-02-01', '2026-01-01', '2026-01-31')).toBe(false);
        expect(inDateRange('2025-12-31', '2026-01-01')).toBe(false);
    });
});
