<template>
  <LoDLayout :headline="$t('search.label')">

    <template #content>
      <h3>{{$t("search.label")}}</h3>
      
      <!-- Tabs for basic/extended search -->
      <div class="row mb-3">
        <div class="col-12">
          <ul class="nav nav-tabs" id="searchTabs" role="tablist">
            <li class="nav-item" role="presentation">
              <button class="nav-link" id="basic-tab" @click="switchTab('basic')" :class="{active: activeTab === 'basic'}">
                {{ $t('search.basic') }}
              </button>
            </li>
            <li class="nav-item" role="presentation">
              <button class="nav-link" id="extended-tab" @click="switchTab('extended')" :class="{active: activeTab === 'extended'}">
                {{ $t('search.extended') }}
              </button>
            </li>
          </ul>
        </div>
      </div>

      <!-- Basic Search Tab -->
      <div v-if="activeTab === 'basic'" class="row">
        <div class="col-12 col-lg-8">
          <BasicSearchForm
            :searchString="model.freeText"
            v-on:update:searchString="updateFreeText"
            v-on:search="changeSearchString"/>
        </div>
      </div>

      <!-- Extended Search Tab -->
      <div v-if="activeTab === 'extended'" class="row">
        <div class="col-12 col-lg-8">
          <LoDAdvancedSearchForm 
            :allMeta="model.freeText"
            :person="model.advanced?.person"
            :personEntityLink="model.advanced?.personEntityLink"
            :place="model.advanced?.place"
            :subject="model.advanced?.subject"
            :dateRangeRange="model.advanced?.dateRangeRange"
            :dateRangeFrom="model.advanced?.dateRangeFrom"
            :dateRangeTo="model.advanced?.dateRangeTo"
            :dateText="model.advanced?.dateText"
            v-on:update:allMeta="updateFreeText"
            v-on:search="handleAdvancedSearch"
          />
        </div>
      </div>

      <!-- result list and filter -->
      <div class="row results">

        <!-- results -->
        <div class="col-12 col-lg-8 order-2 order-lg-1 results__list">

          <!-- active entity filters -->
          <div
            v-if="model.filters.personEntityLinks.length > 0 || model.filters.orgEntityLinks.length > 0"
            class="entity-filters mb-3 mt-3">
            <LoDEntityFilterChip
              v-for="uri in model.filters.personEntityLinks" :key="`p-${uri}`"
              :uri="uri" type="person"
              v-on:remove="removePersonEntityLink(uri)" />
            <LoDEntityFilterChip
              v-for="uri in model.filters.orgEntityLinks" :key="`o-${uri}`"
              :uri="uri" type="organisation"
              v-on:remove="removeOrgEntityLink(uri)" />
          </div>

          <!-- results: headline and sorting-->
          <div class="row g-0 result-options">
            <div class="col hit-count ms-3">
              <h2>{{ $t('search.hitCount', { count: model.count }) }}</h2>
            </div>
          </div>

          <div class="result_list">
            <div id="hit_list">

              <div
                class="hit_item"
                v-for="(doc, index) in model.result.response.docs" :key="doc.id">


                <div class="row hit_item_head">
                  <div class="col-12">
                    <div class="hit_counter">{{index + 1 + model.start}}</div>
                  </div>
                </div>

                <div class="row hit_item_body">
                  <div class="col-12">
                    <div class="hit_download_box">
                      <a
                        :title="$t('search.preview')"
                        href=""
                        class="hit_option hit_download">
                        <div class="hit_icon"
                          :style="'background-image: url(&quot;' + ditavURL + '/api/iiif/image/v2/thumbnail/' + doc['id'] + '/full/!300,300/0/default.jpg&quot;)'">
                        </div>
                      </a>
                    </div>

                    <h3 class="hit_title">
                      <nuxt-link
                        :to="hitLink(doc, index)"
                        class="main-title">
                        {{ lodDocumentTitle(doc).title }}
                      </nuxt-link>
                    </h3>
                    <div class="hit_number">
                    </div>
                    <div class="hit_abstract">
                      <div v-if="lodDocumentTitle(doc).secondaryTitle">
                        {{ lodDocumentTitle(doc).secondaryTitle }}
                      </div>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>

          <h2 v-if="model.count===0" class="text-center mt-5">{{ $t('search.noHits') }}</h2>

          <SolrPaginator v-on:pageChanged="pageChangedCallback"
                         :count="model.count"
                         :start="model.start"
                         :numPerPage="20"/>
        </div>

        <!-- facets -->
        <div class="col-12 col-lg-4 order-1 order-lg-2 text-end text-lg-start results__facets">
          <div class="facet">
            <h4 class="facet-title">{{ $t("search.facet.translationMode") }}</h4>
            <form class="row p-3">

              <div class="col-12">
                <div class="form-check">
                  <input class="form-check-input" name="translationMode" type="radio"
                         :checked="model.filters.translationMode == TranslationMode.ALL" id="facetTranslationAll"
                         v-on:change="changeTranslationMode(TranslationMode.ALL)">
                  <label class="form-check-label" for="facetTranslationAll">
                    {{ $t("search.facet.all") }}
                  </label>
                </div>
              </div>

              <div class="col-12">
                <div class="form-check">
                  <input class="form-check-input" name="translationMode" type="radio"
                         :checked="model.filters.translationMode == TranslationMode.TRANSLATION_ONLY" id="facetTranslationOnly"
                         v-on:change="changeTranslationMode(TranslationMode.TRANSLATION_ONLY)">
                  <label class="form-check-label" for="facetTranslationOnly">
                    {{ $t("search.facet.translationOnly") }}
                  </label>
                </div>
              </div>

              <div class="col-12">
                <div class="form-check">
                  <input class="form-check-input" name="translationMode" type="radio"
                         :checked="model.filters.translationMode == TranslationMode.ORIGINAL_ONLY" id="facetOriginalOnly"
                         v-on:change="changeTranslationMode(TranslationMode.ORIGINAL_ONLY)">
                  <label class="form-check-label" for="facetOriginalOnly">
                    {{ $t("search.facet.originalOnly") }}
                  </label>
                </div>
              </div>

            </form>


          </div>

          <div class="facet">
            <h4 class="facet-title">{{ $t("search.facet.manuscriptMode") }}</h4>
            <form class="row p-3">

              <div class="col-12">
                <div class="form-check">
                  <input class="form-check-input" name="manuscriptMode" type="radio"
                         :checked="model.filters.manuscriptMode == ManuscriptMode.ALL" id="facetManuscriptAll"
                         v-on:change="changeManuscriptMode(ManuscriptMode.ALL)">
                  <label class="form-check-label" for="facetManuscriptAll">
                    {{ $t("search.facet.all") }}
                  </label>
                </div>
              </div>

              <div class="col-12">
                <div class="form-check">
                  <input class="form-check-input" name="manuscriptMode" type="radio"
                         :checked="model.filters.manuscriptMode == ManuscriptMode.WITH" id="facetManuscriptWith"
                         v-on:change="changeManuscriptMode(ManuscriptMode.WITH)">
                  <label class="form-check-label" for="facetManuscriptWith">
                    {{ $t("search.facet.manuscriptWith") }}
                  </label>
                </div>
              </div>

              <div class="col-12">
                <div class="form-check">
                  <input class="form-check-input" name="manuscriptMode" type="radio"
                         :checked="model.filters.manuscriptMode == ManuscriptMode.WITHOUT" id="facetManuscriptWithout"
                         v-on:change="changeManuscriptMode(ManuscriptMode.WITHOUT)">
                  <label class="form-check-label" for="facetManuscriptWithout">
                    {{ $t("search.facet.manuscriptWithout") }}
                  </label>
                </div>
              </div>

            </form>
          </div>

          <div class="facet">
            <h4 class="facet-title">{{ $t("search.facet.genre") }}</h4>
            <ul class="list-group">
              <li
                v-for="genre in model.facets.genresExpand ? model.facets.genres: model.facets.genres.slice(0,10)"
                :class="model.filters.genres.indexOf(genre.name) > -1 ? 'active' : ''"
                v-on:click="clickGenreFacet(genre.name)"
                class="list-group-item facet-item d-flex justify-content-between align-items-center clickable">
                <div class="d-flex">
                  <i v-if="model.filters.genres.indexOf(genre.name) > -1" class="bi bi-check-square"></i>
                  <i v-else class="bi bi-square"></i>
                  <MODSClassification :app-url="ditavURL" class-id="lod_document_classification" :categ-id="genre.name" />
                </div>
                <span class="badge badge-facet rounded-pill mt-1 ms-1">{{ genre.count }}</span>
              </li>
            </ul>
            <a v-if="model.facets.genresExpand===false && model.facets.genres.length>10"
               href="#more" v-on:click.prevent="model.facets.genresExpand=true" class="d-block">{{ $t('search.facet.showMore') }}</a>
            <a v-if="model.facets.genresExpand===true && model.facets.genres.length>10"
               href="#less" v-on:click.prevent="model.facets.genresExpand=false" class="d-block">{{ $t('search.facet.showLess') }}</a>
          </div>

          <div class="facet">
            <h4 class="facet-title">{{ $t("search.facet.language") }}</h4>
            <ul class="list-group">
              <li
                v-for="language in model.facets.languagesExpand ? model.facets.languages: model.facets.languages.slice(0,10)"
                :class="model.filters.languages.indexOf(language.name) > -1 ? 'active' : ''"
                v-on:click="clickLanguageFacet(language.name)"
                class="list-group-item facet-item d-flex justify-content-between align-items-center clickable">
                <div class="d-flex">
                  <i v-if="model.filters.languages.indexOf(language.name) > -1" class="bi bi-check-square"></i>
                  <i v-else class="bi bi-square"></i>
                  <MODSClassification :app-url="ditavURL" class-id="rfc5646" :categ-id="language.name" />
                </div>
                <span class="badge badge-facet rounded-pill mt-1 ms-1">{{ language.count }}</span>
              </li>
            </ul>
            <a v-if="model.facets.languagesExpand===false && model.facets.languages.length>10"
               href="#more" v-on:click.prevent="model.facets.languagesExpand=true" class="d-block">{{ $t('search.facet.showMore') }}</a>
            <a v-if="model.facets.languagesExpand===true && model.facets.languages.length>10"
               href="#less" v-on:click.prevent="model.facets.languagesExpand=false" class="d-block">{{ $t('search.facet.showLess') }}</a>
          </div>

          <div class="facet">
            <h4 class="facet-title">{{ $t("search.facet.author") }}</h4>
            <ul class="list-group">
              <li
                v-for="author in model.facets.authorsExpand ? model.facets.authors: model.facets.authors.slice(0,10)"
                :class="model.filters.authors.indexOf(author.name) > -1 ? 'active' : ''"
                v-on:click="clickAuthorFacet(author.name)"
                class="list-group-item facet-item d-flex justify-content-between align-items-center clickable">
                <div class="d-flex">
                  <i v-if="model.filters.authors.indexOf(author.name) > -1" class="bi bi-check-square"></i>
                  <i v-else class="bi bi-square"></i>
                 {{ author.name }}
                </div>
                <span class="badge badge-facet rounded-pill mt-1 ms-1">{{ author.count }}</span>
              </li>
            </ul>
            <a v-if="model.facets.authorsExpand===false && model.facets.authors.length>10"
               href="#more" v-on:click.prevent="model.facets.authorsExpand=true" class="d-block">{{ $t('search.facet.showMore') }}</a>
            <a v-if="model.facets.authorsExpand===true && model.facets.authors.length>10"
               href="#less" v-on:click.prevent="model.facets.authorsExpand=false" class="d-block">{{ $t('search.facet.showLess') }}</a>
          </div>

          <div class="facet">
            <h4 class="facet-title">{{ $t("search.facet.recipient") }}</h4>
            <ul class="list-group">
              <li
                v-for="recipient in model.facets.recipientsExpand ? model.facets.recipients: model.facets.recipients.slice(0,10)"
                :class="model.filters.recipients.indexOf(recipient.name) > -1 ? 'active' : ''"
                v-on:click="clickRecipientFacet(recipient.name)"
                class="list-group-item facet-item d-flex justify-content-between align-items-center clickable">
                <div class="d-flex">
                  <i v-if="model.filters.recipients.indexOf(recipient.name) > -1" class="bi bi-check-square"></i>
                  <i v-else class="bi bi-square"></i>
                  {{ recipient.name }}
                </div>
                <span class="badge badge-facet rounded-pill mt-1 ms-1">{{ recipient.count }}</span>
              </li>
            </ul>
            <a v-if="model.facets.recipientsExpand===false && model.facets.recipients.length>10"
               href="#more" v-on:click.prevent="model.facets.recipientsExpand=true" class="d-block">{{ $t('search.facet.showMore') }}</a>
            <a v-if="model.facets.recipientsExpand===true && model.facets.recipients.length>10"
               href="#less" v-on:click.prevent="model.facets.recipientsExpand=false" class="d-block">{{ $t('search.facet.showLess') }}</a>
          </div>

        </div>
      </div>

    </template>

  </LoDLayout>
</template>

<script setup lang="ts">

import {type LocationQuery} from "vue-router";
import {getMyCoReIdNumber} from "~/api/MyCoRe";
import { lodDocumentTitle } from '~/api/LodMapHelper';
import {trimString} from "~/api/Utils";
import {
  buildLodSearchRequestURL, type LodFilters, lodModelToQuery, lodQueryToModel,
  ManuscriptMode, TranslationMode, type LodAdvancedSearch
} from "~/api/LodSearchHelper";
import LoDAdvancedSearchForm from "~/components/LoDAdvancedSearchForm.vue";

const {$ditavSolrURL} = useNuxtApp();
const {$ditavURL} = useNuxtApp();
const route = useRoute();
const ditavSolrURL = $ditavSolrURL();
const ditavURL = $ditavURL();

const advancedQueryKeys = [
  'allMeta', 'person', 'advancedPersonEntityLink', 'place', 'subject',
  'dateRangeRange', 'dateRangeFrom', 'dateRangeTo', 'dateText'
];

const hasAdvancedQuery = (query: LocationQuery) => advancedQueryKeys.some((key) => {
  const value = query[key];
  return Array.isArray(value)
    ? value.some((entry) => entry?.trim())
    : typeof value === 'string' && value.trim().length > 0;
});

const activeTab = ref<'basic' | 'extended'>(hasAdvancedQuery(route.query) ? 'extended' : 'basic');

const switchTab = (tab: 'basic' | 'extended') => {
  activeTab.value = tab;
}

interface FacetEntry {
  name: string,
  count: number
}

const model = reactive({
  searchString: route.query.q as string || "*",
  freeText: '',
  result: null as any,
  count: 0,
  start: parseInt(route.query.start as string) || 0,
  filters: { // enabled
    genres: [],
    languages: [],
    authors: [],
    recipients: [],
    personEntityLinks: [],
    orgEntityLinks: [],
    translationMode: TranslationMode.ALL,
    manuscriptMode: ManuscriptMode.ALL,
  } as LodFilters,
  advanced: {} as LodAdvancedSearch,
  facets: {
    genres: [] as FacetEntry[],
    genresExpand: false,
    languages: [] as FacetEntry[],
    languagesExpand: false,
    authors: [] as FacetEntry[],
    authorsExpand: false,
    recipients: [] as FacetEntry[],
    recipientsExpand: false
  }
});

const updateFreeText = (value: string) => {
  model.freeText = value;
}

const restoreSearchModelFromQuery = (query: LocationQuery) => {
  lodQueryToModel(query, model);
  const hasAdvancedAllMeta = query.allMeta !== undefined;
  const advancedFreeText = hasAdvancedAllMeta ? model.advanced.allMeta : undefined;
  const freeText = advancedFreeText && advancedFreeText !== '*'
    ? advancedFreeText
    : model.searchString !== '*'
      ? model.searchString
      : '';
  model.freeText = freeText;
  model.searchString = freeText || '*';
  model.advanced.allMeta = hasAdvancedAllMeta ? advancedFreeText : undefined;
}



watch(() => route.query, async (newQueryString: LocationQuery, old: LocationQuery) => {
  if (!hasAdvancedQuery(old) && hasAdvancedQuery(newQueryString)) {
    activeTab.value = 'extended';
  }
  restoreSearchModelFromQuery(newQueryString);
  await search();
});


const search = async () => {
  const url = buildLodSearchRequestURL(ditavSolrURL, model.searchString, model.filters, model.start, 20, model.advanced);

  model.result = await fetch(url, {
    method: "GET",
    headers: {
      "Accept": "application/json",
    }
  }).then((resp) => resp.json());

  model.count = model.result.response.numFound;
  const categoryTopFacet = model.result?.facet_counts?.facet_fields?.['category.top'] || [];
  model.facets.genres = [];
  model.facets.languages = [];
  model.facets.authors = [];
  model.facets.recipients = [];
  for (let i = 0; i < categoryTopFacet.length; i += 2) {
    const value = categoryTopFacet[i] as string;
    if (value?.startsWith('lod_document_classification:')) {
      model.facets.genres.push({
        name: value.split(':')[1],
        count: categoryTopFacet[i + 1]
      });
    } else if (value?.startsWith('rfc5646:')) {
      model.facets.languages.push({
        name: value.split(':')[1],
        count: categoryTopFacet[i + 1]
      });
    }
  }

  const authorFacet = model.result?.facet_counts?.facet_fields?.['ditav.mods.origin.author.facet'] || [];
  for (let i = 0; i < authorFacet.length; i += 2) {
    model.facets.authors.push({
      name: authorFacet[i] as string,
      count: authorFacet[i + 1]
    });
  }

  const recipientFacet = model.result?.facet_counts?.facet_fields?.['ditav.mods.origin.receipient.facet'] || [];
  for (let i = 0; i < recipientFacet.length; i += 2) {
    model.facets.recipients.push({
      name: recipientFacet[i] as string,
      count: recipientFacet[i + 1]
    });
  }

}

const clickGenreFacet = async (genre: string) => {
  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      genres: model.filters.genres.indexOf(genre) > -1 ? model.filters.genres.filter((g) => g !== genre) : [...model.filters.genres, genre],
      start: 0
    }
  })
}

const clickLanguageFacet = async (language: string) => {
  const languages = model.filters.languages.indexOf(language) > -1
    ? model.filters.languages.filter((l) => l !== language)
    : [...model.filters.languages, language];

  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      languages,
      start: '0'
    }
  });
};

const clickAuthorFacet = async (author: string) => {
  const authors = model.filters.authors.indexOf(author) > -1
    ? model.filters.authors.filter((a) => a !== author)
    : [...model.filters.authors, author];

  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      authors,
      start: '0'
    }
  });
};

const clickRecipientFacet = async (recipient: string) => {
  const recipients = model.filters.recipients.indexOf(recipient) > -1
    ? model.filters.recipients.filter((r) => r !== recipient)
    : [...model.filters.recipients, recipient];

  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      recipients,
      start: '0'
    }
  });
};

const removePersonEntityLink = async (uri: string) => {
  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      personEntityLink: model.filters.personEntityLinks.filter((u) => u !== uri),
      start: 0
    }
  })
}

const removeOrgEntityLink = async (uri: string) => {
  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      orgEntityLink: model.filters.orgEntityLinks.filter((u) => u !== uri),
      start: 0
    }
  })
}

const pageChangedCallback = async (page: number) => {
  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      start: (page - 1) * 20
    }
  })
}

const changeManuscriptMode = async (mm: ManuscriptMode) => {
  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      manuscriptMode: mm,
      start: 0
    }
  })
}

const changeTranslationMode = async (tm: TranslationMode) => {
  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      translationMode: tm,
      start: 0
    }
  })
}

const changeSearchString = async (event: { searchString: string }) => {
  model.freeText = event.searchString;
  model.searchString = event.searchString || '*';
  model.advanced.allMeta = undefined;
  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      q: event.searchString,
      start: 0
    }
  })
}

const handleAdvancedSearch = async (advanced: LodAdvancedSearch) => {
  const previousPersonEntityLink = model.advanced.personEntityLink;
  if (previousPersonEntityLink) {
    model.filters.personEntityLinks = model.filters.personEntityLinks
      .filter((uri) => uri !== previousPersonEntityLink);
  }
  if (advanced.personEntityLink) {
    model.filters.personEntityLinks = [
      ...model.filters.personEntityLinks.filter((uri) => uri !== advanced.personEntityLink),
      advanced.personEntityLink
    ];
  }
  model.freeText = advanced.allMeta || '';
  model.searchString = model.freeText || '*';
  model.advanced = advanced;
  await navigateTo({
    query: {
      ...lodModelToQuery(model),
      start: 0
    }
  });
}

const hitLink = (doc: any, index: number) => {
  const query = lodModelToQuery(model);
  query.start = model.start + index;
  const params = new URLSearchParams();
  for (const key of Object.keys(query)) {
    const value = query[key];
    if (Array.isArray(value)) {
      for (const entry of value) {
        params.append(key, String(entry));
      }
    } else {
      params.append(key, String(value));
    }
  }
  return `/languages-of-diplomacy/documents/${getMyCoReIdNumber(doc['id'])}?${params.toString()}`;
}

restoreSearchModelFromQuery(route.query);
await search();


</script>

<style scoped>

.clickable {
  cursor: pointer;
}

</style>