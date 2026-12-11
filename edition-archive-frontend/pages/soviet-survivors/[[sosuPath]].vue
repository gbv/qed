<template>
  <SovietSurvivorsLayout>

    <template #content>
      <CMSPage default-language="en" :languages="['de', 'en', 'uk', 'ru']" :slug="`/qed${path}`"/>

      <div v-if="$route.path=='/soviet-survivors/' && solrResponse!=null" class="row">
        <div class="col-12">
          <client-only>
            <MapWithMetadata ref="sosuMap"
                             :center-x="20.019309"
                             :center-y="52.114829"
                             :solr-response="solrResponse"
                             v-on:object-selected="objectSelected"
            >
              <template #metadata="{ solrdocs }">
                <div class="card documents_card m-3">
                  <div class="card-header">
                    <div class="text-end">
                      <span class="bi bi-x" v-on:click="unselectAll" :title="$t('button.close')">
                      </span>
                    </div>
                  </div>
                  <div class="card-body">
                    <div class="row document mt-5" v-for="selectedObject in solrdocs">
                      <div class="row">
                        <div class="col-12">
                          <h3 class="text-center">
                            <nuxt-link
                              :to="hitLink(selectedObject)"
                              class="main-title">
                              {{ selectedObject["mods.title.main"] }}
                            </nuxt-link>
                          </h3>
                        </div>
                      </div>
                      <div v-if="selectedObject['derCount'] > 0" class="row mt-1">
                        <div class="col-12 text-center">
                          <IiifThumbnail :app-url="$sovietSurviorsURL()" :id="selectedObject['id']" />
                        </div>
                      </div>
                      <div class="row mt-1">
                        <div class="col-12">
                          <div class="abstract">
                            <div v-if="selectedObject['mods.abstract']?.length>0">
                              {{ trimString(selectedObject["mods.abstract"][0]) }}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

            </MapWithMetadata>
          </client-only>
        </div>
      </div>

    </template>

  </SovietSurvivorsLayout>
</template>

<script lang="ts" setup>

import {getMyCoReIdNumber} from "~/api/MyCoRe";
import {trimString} from "~/api/Utils";
import {SoSuEditionMetadataId} from "~/api/SearchHelper";

const {path} = useRoute()
const {$sovietSurvivorsSolrURL} = useNuxtApp();
const solrResponse = ref(null as any);

const selectedObject = ref(null as any);

if (path === '/soviet-survivors/') {
  const {data, error} = await useAsyncData('solr-response', () => {
    return $fetch($sovietSurvivorsSolrURL() + `?q=%2BobjectType%3A"mods"&rows=99999&fq=common.mods.coordinates.str:*&fq=objectProject:sovsurv&fq=NOT%28id%3A${SoSuEditionMetadataId}%29&fl=id,common.mods.coordinates,mods.abstract,mods.title.main,derCount&wt=json`);
  });

  if (error.value) {
    showError(
      createError({
        statusCode: 404,
        statusMessage: 'Not Found',
      })
    );
  } else {
    solrResponse.value = data.value;
  }
}

const objectSelected = (object: any | null) => {
  if (object == null) {
    selectedObject.value = null;
    return;
  }

  selectedObject.value = object;

}

const hitLink = (doc: any) => {
  return `/soviet-survivors/documents/${getMyCoReIdNumber(doc['id'])}`;
}

const mapComponent = useTemplateRef('sosuMap');
const unselectAll = () => {
  if (mapComponent.value) {
    mapComponent.value.unselectAll();
  }
}

</script>
<style scoped>
.documents_card {
  height: 350px !important;
}

.documents_card .card-body {
  overflow: scroll;
}

.document:not(:last-child) {
  border-bottom: 1px solid;
  border-image: linear-gradient(to right, transparent, #006978, transparent) 1;
  padding-bottom: 2rem;
  margin-bottom: 2rem;
}

.abstract {
  text-align: justify;
  hyphens: auto;
  -webkit-hyphens: auto;
  -ms-hyphens: auto;
  word-break: break-word;
  /* Optional: Mindestbreite für Trennung */
  hyphenate-limit-chars: 6 3 3;
  /* Optional: Sprache für korrekte Trennung */

}


</style>

<style>
.ol-overlay-container {
  width: 30% !important;
  min-width: 300px !important;
}

</style>