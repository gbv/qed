import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { defineComponent, h, ref, watch } from 'vue';
import BasicSearchForm from '~/components/BasicSearchForm.vue';
import LoDAdvancedSearchForm from '~/components/LoDAdvancedSearchForm.vue';
import { lodDocumentTitle } from '~/api/LodMapHelper';
import {
  buildLodSearchRequestURL,
  ManuscriptMode,
  TranslationMode,
  type LodAdvancedSearch,
  type LodFilters
} from '~/api/LodSearchHelper';

const filters: LodFilters = {
  genres: [],
  languages: [],
  authors: [],
  recipients: [],
  personEntityLinks: [],
  orgEntityLinks: [],
  translationMode: TranslationMode.ALL,
  manuscriptMode: ManuscriptMode.ALL
};

interface LodResultDocument {
  id: string;
  'ditav.mods.title.lang.en'?: string[];
  'mods.title.main'?: string;
  'mods.title'?: string[];
}

const SearchHarness = defineComponent({
  setup() {
    const resultCount = ref(0);
    const resultDocs = ref<LodResultDocument[]>([]);
    const requestUrl = ref('');
    const freeText = ref('');

    const search = async (searchString: string, advanced?: LodAdvancedSearch) => {
      const requestFilters = advanced?.personEntityLink
        ? { ...filters, personEntityLinks: [advanced.personEntityLink] }
        : filters;
      requestUrl.value = buildLodSearchRequestURL(
        'https://ditav.gbv.de/api/v1/search/',
        searchString,
        requestFilters,
        0,
        20,
        advanced
      );
      const response = await fetch(requestUrl.value);
      const result = await response.json();
      resultCount.value = result.response.numFound;
      resultDocs.value = result.response.docs;
    };

    return () => h('div', [
      h(BasicSearchForm, {
        searchString: freeText.value,
        'onUpdate:searchString': (value: string) => {
          freeText.value = value;
        },
        onSearch: ({ searchString }: { searchString: string }) => {
          void search(searchString);
        }
      }),
      h(LoDAdvancedSearchForm, {
        allMeta: freeText.value,
        'onUpdate:allMeta': (value: string) => {
          freeText.value = value;
        },
        onSearch: (advanced: LodAdvancedSearch) => {
          void search('*', advanced);
        }
      }),
      h('output', { 'data-testid': 'result-count' }, String(resultCount.value)),
      h('ul', { 'data-testid': 'result-ids' },
        resultDocs.value.map(doc => {
          const titles = lodDocumentTitle(doc);
          return h('li', { key: doc.id }, [
            h('span', { 'data-testid': `title-${doc.id}` }, titles.title),
            h('span', { 'data-testid': `secondary-title-${doc.id}` }, titles.secondaryTitle),
            doc.id
          ]);
        })
      ),
      h('output', { 'data-testid': 'request-url' }, requestUrl.value)
    ]);
  }
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

interface AdvancedFieldCase {
  name: string;
  inputs: { selector: string; value: string | boolean }[];
  expectedFilters: string[];
  suggestionType?: 'person' | 'place';
  selectPersonSuggestion?: boolean;
  expectedEntityUri?: string;
  expectedCount?: number;
  expectedId?: string;
}

const advancedFieldCases: AdvancedFieldCase[] = [
  {
    name: 'free text',
    inputs: [{ selector: '#searchAllMeta', value: 'treaty' }],
    expectedFilters: ['(allMeta:"treaty" OR allMeta.ru:"treaty")']
  },
  {
    name: 'person',
    inputs: [{ selector: '#searchPerson', value: 'Ivan Petrov' }],
    suggestionType: 'person',
    expectedFilters: [
      '(ditav.mods.origin.author.facet:"Ivan Petrov" OR ditav.mods.origin.receipient.facet:"Ivan Petrov" OR allMeta:"Ivan Petrov" OR allMeta.ru:"Ivan Petrov")'
    ]
  },
  {
    name: 'partial place',
    inputs: [{ selector: '#searchPlace', value: 'Petersburg' }],
    suggestionType: 'place',
    expectedFilters: ['ditav.mods.place:Petersburg'],
    expectedCount: 1,
    expectedId: 'lod_mods_00000042'
  },
  {
    name: 'subject',
    inputs: [{ selector: '#searchSubject', value: 'sovereignty' }],
    expectedFilters: ['mods.subject:"sovereignty"']
  },
  {
    name: 'date',
    inputs: [{ selector: '#searchDate', value: '1715' }],
    expectedFilters: [
      'ditav.mods.dateCreated.start:[* TO 1715-12-31]',
      'ditav.mods.dateCreated.end:[1715 TO *]'
    ]
  },
  {
    name: 'date span',
    inputs: [
      { selector: '#dateRangeLabel', value: true },
      { selector: '#searchDateFrom', value: '1715' },
      { selector: '#searchDateTo', value: '1716' }
    ],
    expectedFilters: [
      'ditav.mods.dateCreated.start:[* TO 1716-12-31]',
      'ditav.mods.dateCreated.end:[1715 TO *]'
    ]
  },
  {
    name: 'date range from only',
    inputs: [
      { selector: '#dateRangeLabel', value: true },
      { selector: '#searchDateFrom', value: '1715' }
    ],
    expectedFilters: ['ditav.mods.dateCreated.end:[1715 TO *]']
  },
  {
    name: 'date range to only',
    inputs: [
      { selector: '#dateRangeLabel', value: true },
      { selector: '#searchDateTo', value: '1716' }
    ],
    expectedFilters: ['ditav.mods.dateCreated.start:[* TO 1716-12-31]']
  },
  {
    name: 'selected person entity link',
    inputs: [{ selector: '#searchPerson', value: 'Ivan Petrov' }],
    suggestionType: 'person',
    selectPersonSuggestion: true,
    expectedEntityUri: 'http://uri.gbv.de/terminology/lod_persons/94528133-e16c-4760-877c-51f2cf342f30',
    expectedFilters: []
  },
  {
    name: 'date text',
    inputs: [{ selector: '#searchDateText', value: '[1715-04-04]' }],
    expectedFilters: ['ditav.mods.displayDate.search:"[1715-04-04]"']
  }
];

describe('LoD search forms', () => {
  let requestUrls: string[] = [];
  let wrapper: ReturnType<typeof mount> | undefined;

  beforeEach(() => {
    requestUrls = [];
    vi.stubGlobal('ref', ref);
    vi.stubGlobal('watch', watch);
    vi.stubGlobal('useI18n', () => ({ locale: ref('en') }));
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const requestUrl = String(input);
      requestUrls.push(requestUrl);

      if (requestUrl.startsWith('https://api.dante.gbv.de/')) {
        // Mirror the real DANTE suggest response: [searchTerm, labels[], altLabels[], uris[]]
        const type = new URL(requestUrl).searchParams.get('type');
        return jsonResponse([
          type === 'person' ? 'ivan petrov' : 'petersburg',
          [type === 'person' ? 'Ivan Petrov' : 'Petersburg'],
          [''],
          [type === 'person'
            ? 'http://uri.gbv.de/terminology/lod_persons/94528133-e16c-4760-877c-51f2cf342f30'
            : 'http://uri.gbv.de/terminology/lod_places/558356e1-c944-4664-a405-a66407a56c5f']
        ]);
      }

      const url = new URL(requestUrl);
        const isPlaceSearch = url.searchParams.getAll('fq')
          .includes('ditav.mods.place:Petersburg');
      const docs = isPlaceSearch
        ? [{ id: 'lod_mods_00000042', 'ditav.mods.title.lang.en': ['Saint Petersburg'] }]
        : [
          {
            id: 'lod_mods_00000001',
            'ditav.mods.title.lang.en': ['English title'],
            'mods.title.main': 'Original title'
          },
          { id: 'lod_mods_00000002', 'mods.title.main': 'Fallback title' },
          { id: 'lod_mods_00000003', 'mods.title': ['Legacy title'] },
          { id: 'lod_mods_00000004' }
        ];
      return jsonResponse({
        response: {
          numFound: isPlaceSearch ? 1 : 4048,
          docs
        }
      });
    }));
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
    vi.unstubAllGlobals();
  });

  it('submits the default search and returns LoD records without an objectKind filter', async () => {
    wrapper = mount(SearchHarness, {
      global: { mocks: { $t: (key: string) => key } }
    });

    const basicForm = wrapper.findAll('form')[0];
    expect(basicForm).toBeDefined();
    await basicForm!.find('input[type="search"]').setValue('*');
    await basicForm!.trigger('submit');
    await flushPromises();

    const requestUrl = new URL(wrapper.get('[data-testid="request-url"]').text());
    expect(requestUrl.pathname).toBe('/servlets/solr/find');
    expect(requestUrl.searchParams.get('condQuery')).toBe('*');
    const baseFilter = requestUrl.searchParams.getAll('fq')[0] || '';
    expect(baseFilter).toContain('objectType:mods');
    expect(baseFilter).toContain('state:published');
    expect(baseFilter).toContain('objectProject:lod');
    expect(baseFilter).not.toContain('objectKind');
    expect(wrapper.get('[data-testid="result-count"]').text()).toBe('4048');
    expect(wrapper.get('[data-testid="result-ids"]').text()).toContain('lod_mods_00000001');
  });

  it('renders the English title and safely falls back when it is missing', async () => {
    wrapper = mount(SearchHarness, {
      global: { mocks: { $t: (key: string) => key } }
    });

    const basicForm = wrapper.findAll('form')[0];
    expect(basicForm).toBeDefined();
    await basicForm!.trigger('submit');
    await flushPromises();

    expect(wrapper.get('[data-testid="title-lod_mods_00000001"]').text()).toBe('English title');
    expect(wrapper.get('[data-testid="secondary-title-lod_mods_00000001"]').text())
      .toBe('Original title');
    expect(wrapper.get('[data-testid="title-lod_mods_00000002"]').text()).toBe('Fallback title');
    expect(wrapper.get('[data-testid="secondary-title-lod_mods_00000002"]').text()).toBe('');
    expect(wrapper.get('[data-testid="title-lod_mods_00000003"]').text()).toBe('Legacy title');
    expect(wrapper.get('[data-testid="title-lod_mods_00000004"]').text()).toBe('lod_mods_00000004');
  });

  it('synchronizes the simple and advanced free-text inputs while typing', async () => {
    wrapper = mount(SearchHarness, {
      global: { mocks: { $t: (key: string) => key } }
    });

    const basicInput = wrapper.findAll('form')[0]!.find('input[type="search"]');
    const advancedInput = wrapper.findAll('form')[1]!.find('#searchAllMeta');

    await basicInput.setValue('treaty');
    expect((advancedInput.element as HTMLInputElement).value).toBe('treaty');

    await advancedInput.setValue('correspondence');
    expect((basicInput.element as HTMLInputElement).value).toBe('correspondence');
  });

  it.each(advancedFieldCases)(
    'submits the $name field and displays matching records',
    async ({
      inputs,
      suggestionType,
      selectPersonSuggestion,
      expectedEntityUri,
      expectedFilters,
      expectedCount,
      expectedId
    }) => {
      wrapper = mount(SearchHarness, {
        global: { mocks: { $t: (key: string) => key } }
      });

      const advancedForm = wrapper.findAll('form')[1];
      expect(advancedForm).toBeDefined();
      for (const { selector, value } of inputs) {
        await advancedForm!.find(selector).setValue(value);
      }
      if (suggestionType) {
        await vi.waitFor(() => {
          expect(requestUrls.some(url => url.includes(`type=${suggestionType}`))).toBe(true);
        });
        if (suggestionType === 'person') {
          expect(requestUrls.some(url =>
            new URL(url).searchParams.get('voc') === 'lod_persons'
          )).toBe(true);
        }
      }
      if (selectPersonSuggestion) {
        await vi.waitFor(() => {
          expect(advancedForm!.find('.suggest-dropdown .list-group-item').exists()).toBe(true);
        });
        await advancedForm!.find('.suggest-dropdown .list-group-item').trigger('click');
      }
      await advancedForm!.trigger('submit');
      await flushPromises();

      const requestUrl = new URL(wrapper.get('[data-testid="request-url"]').text());
      const requestFilters = requestUrl.searchParams.getAll('fq');
      for (const expectedFilter of expectedFilters) {
        expect(requestFilters).toContain(expectedFilter);
      }
      if (expectedEntityUri) {
        expect(requestFilters.some(filter =>
          filter.includes('ditav.mods.dante_metadata_pers_link')
          && filter.includes(expectedEntityUri)
        )).toBe(true);
        expect(requestFilters.some(filter => filter.includes('ditav.mods.origin.author.facet')))
          .toBe(false);
      }
      expect(wrapper.get('[data-testid="result-count"]').text())
        .toBe(String(expectedCount ?? 4048));
      expect(wrapper.get('[data-testid="result-ids"]').text())
        .toContain(expectedId ?? 'lod_mods_00000001');
    }
  );
});
