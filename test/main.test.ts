import { describe, expect, it } from 'vitest';

import { transformSearchHit } from '../src/transform.js';

describe('transformSearchHit', () => {
    it('builds SEC archive URLs from a real EDGAR search hit identifier', () => {
        const item = transformSearchHit(
            {
                _id: '0001683168-20-000837:radnet_8k-ex9901.htm',
                _source: {
                    ciks: ['0000790526'],
                    display_names: ['RADNET INC (RDNT) (CIK 0000790526)'],
                    form: '8-K',
                    adsh: '0001683168-20-000837',
                    file_date: '2020-03-09',
                    items: ['2.02', '9.01'],
                },
            },
            'artificial intelligence',
            '2026-07-18T00:00:00.000Z',
        );

        expect(item?.filingUrl).toBe(
            'https://www.sec.gov/Archives/edgar/data/790526/000168316820000837/radnet_8k-ex9901.htm',
        );
        expect(item?.tickers).toEqual(['RDNT']);
    });

    it('parses comma-separated tickers in a single parenthesis group', () => {
        const item = transformSearchHit(
            {
                _id: '0001062993-26-001960:form8k.htm',
                _source: {
                    ciks: ['0001498148'],
                    display_names: [
                        'Artificial Intelligence Technology Solutions Inc.  (AITX, AITX-PW) (CIK 0001498148)',
                    ],
                    adsh: '0001062993-26-001960',
                },
            },
            'artificial intelligence',
            '2026-07-30T00:00:00.000Z',
        );

        expect(item?.companyName).toBe('Artificial Intelligence Technology Solutions Inc.');
        expect(item?.tickers).toEqual(['AITX', 'AITX-PW']);
    });
});
