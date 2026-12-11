import type {LocationQuery} from "vue-router";

export const SoSuEditionMetadataId = "sovsurv_mods_00000001";

export const SoSuFilterParams = [
  "objectKind:mycoreobject",
  "objectType:mods",
  "state:published",
  "objectProject:sovsurv",
  `NOT(id:${SoSuEditionMetadataId})`
];

export const SoSuParams = [
  "wt=json",
  "indent=true",
  "sort=id asc",
  "facet.field=category.top",
];

export enum TranslationMode {
  ALL = "ALL",
  ORIGINAL_ONLY = "ORIGINAL_ONLY",
  TRANSLATION_ONLY = "TRANSLATION_ONLY"
}

export interface Filters {
  genres: string[];
  languages: string[];
  keywordEntityLinks: string[];
  translationMode: TranslationMode;
}

export function buildSOSUSearchRequestURL(url: string, search: string | null, filters: Filters, start: number, rows = 20) {
  const escaped = search?.replace(/(["\\])/g, '\\$1');
  const queryTerm = escaped && escaped !== "*" ? `"${escaped}"` : "*";
  const query = `allMeta:${encodeURIComponent(queryTerm)}`
  const genreFilter = filters?.genres?.length > 0
    ? `fq=category.top:(${filters.genres.map(genre => `%22sovsurv_document_classification:${genre}%22`).join("%20AND%20")})`
    : '';
  const languageFilter = filters?.languages?.length > 0
    ? `fq=category.top:(${filters.languages.map(language => `%22rfc5646:${language}%22`).join("%20AND%20")})`
    : '';
  const keywordEntityFilters = filters?.keywordEntityLinks?.map(uri => `fq=ditav.mods.dante_metadata_link:%22${encodeURIComponent(uri)}%22`) || [];
  let translationFilter = '';
  switch (filters.translationMode) {
    case TranslationMode.ALL:
      // empty filter
      break;
    case TranslationMode.TRANSLATION_ONLY:
      translationFilter = "fq=mods.relatedItem.original:*";
      break;
    case TranslationMode.ORIGINAL_ONLY:
      translationFilter = "fq=NOT%28mods.relatedItem.original:*%29";
      break;
  }
  let filtersParams = [genreFilter, languageFilter, translationFilter, ...keywordEntityFilters, ...SoSuParams].filter(s=>s.length>0).join("&");
  return `${url}?q=${query}&fq=${SoSuFilterParams.join("%20AND%20")}&${filtersParams}&start=${start}&rows=${rows}&facet=true`;
}


export function modelToQuery(model: any): any {
  const query: any = {
    q: model.searchString,
  }


  query.start = model.start.toString();


  if (model.filters.genres.length > 0) {
    query.genres = model.filters.genres.slice();
  }

  if (model.filters.languages.length > 0) {
    query.languages = model.filters.languages;
  }

  if (model.filters.keywordEntityLinks.length > 0) {
    query.keywordEntityLink = model.filters.keywordEntityLinks.slice();
  }

  if (model.filters.translationMode !== TranslationMode.ALL) {
    query.translationMode = model.filters.translationMode;
  }

  return query;
}

 export function queryToModel(query: LocationQuery, model:any) {
  model.searchString = query.q as string || "*";
  if (query.start) {
    model.start = parseInt(query.start as string);
  } else {
    model.start = 0;
  }

  if (query.genres) {
    if (Array.isArray(query.genres)) {
      model.filters.genres = query.genres as string[];
    } else {
      model.filters.genres = [query.genres as string];
    }
  }

  if (query.languages) {
    if (Array.isArray(query.languages)) {
      model.filters.languages = query.languages as string[];
    } else {
      model.filters.languages = [query.languages as string];
    }
  }

  if (query.keywordEntityLink) {
    model.filters.keywordEntityLinks = Array.isArray(query.keywordEntityLink)
      ? query.keywordEntityLink as string[]
      : [query.keywordEntityLink as string];
  } else {
    model.filters.keywordEntityLinks = [];
  }

  if (query.translationMode) {
    model.filters.translationMode = query.translationMode as TranslationMode;
  }
}
