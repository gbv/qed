import { describe, expect, it } from 'vitest';
import { buildSOSUSearchRequestURL, TranslationMode, type Filters } from '~/api/SearchHelper';

describe('Soviet-survivor search URL', () => {
  it('uses the Ditav search endpoint and limits results to the Soviet-survivor project', () => {
    const filters: Filters = {
      genres: [],
      languages: [],
      keywordEntityLinks: [],
      translationMode: TranslationMode.ALL
    };

    const url = new URL(buildSOSUSearchRequestURL(
      'https://ditav-test.gbv.de/api/v1/search/',
      'test phrase',
      filters,
      0
    ));

    expect(url.pathname).toBe('/api/v1/search/');
    expect(url.searchParams.get('q')).toBe('allMeta:"test phrase"');
    expect(url.searchParams.get('fq')).toContain('objectProject:sovsurv');
    expect(url.searchParams.get('fq')).toContain('state:published');
    expect(url.searchParams.get('fq')).toContain('NOT(id:sovsurv_mods_00000001)');
  });

  it('facets and filters genres using the Soviet-survivor classification', () => {
    const filters: Filters = {
      genres: ['interview', 'memoir'],
      languages: ['ru'],
      keywordEntityLinks: [],
      translationMode: TranslationMode.ALL
    };

    const url = new URL(buildSOSUSearchRequestURL(
      'https://ditav-test.gbv.de/api/v1/search/',
      '*',
      filters,
      0
    ));

    expect(url.searchParams.getAll('facet.field')).toContain('category.top');
    expect(url.searchParams.getAll('fq')).toContain(
      'category.top:("sovsurv_document_classification:interview" AND "sovsurv_document_classification:memoir")'
    );
    expect(url.searchParams.getAll('fq')).toContain('category.top:("rfc5646:ru")');
    expect(url.searchParams.getAll('facet.field')).not.toContain('survivors.mods.language');
  });
});
