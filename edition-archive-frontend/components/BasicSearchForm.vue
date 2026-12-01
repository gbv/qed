<template>
  <div class="row">
    <div class="col-12">
      <form v-on:submit.prevent="submit" >
        <div class="input-group">
          <input type="search" class="form-control" :value="searchString" @input="updateSearchString">
          <button type="submit" class="btn btn-primary">
            {{ $t("search.submit") }}
            <i class="bi bi-search ms-1"></i>
          </button>
        </div>
        <div class="form-text text-start ms-2">{{ $t("search.submitHelp") }}</div>
      </form>
    </div>
  </div>

</template>

<script setup lang="ts">

const emit = defineEmits(["search", "update:searchString"])
const props = defineProps({
  searchString: { type: String, default: "*" }
});
const searchString = ref(props.searchString);

watch(() => props.searchString, (newSearchString) => {
  searchString.value = newSearchString;
});

const updateSearchString = (event: Event) => {
  searchString.value = (event.target as HTMLInputElement).value;
  emit("update:searchString", searchString.value);
}

const submit = () => {
  if (searchString != null) {
    emit("search", {searchString: searchString.value})
  }
}

</script>

<style scoped>

</style>