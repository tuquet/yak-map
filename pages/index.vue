<script setup lang="ts">
import { onKeyStroke, useDark, useIntervalFn, useUrlSearchParams } from '@vueuse/core'
import { computed, ref, shallowRef, watch } from 'vue'
import YakMap from '../components/YakMap.vue'

const STEP_INTERVAL_MS = 3000

const query = useUrlSearchParams('history', {
  initialValue: {
    clicks: 1,
    mode: 'all' as 'all' | 'steps',
    embedded: false,
    secondary: true,
  },
  removeFalsyValues: true,
  removeNullishValues: true,
})

const isEditing = computed(() => import.meta.hot && query.mode === 'all')
const isDark = useDark()
const isLooping = ref(true)

function toggleDark() {
  isDark.value = !isDark.value
}

function onEdit(data: any) {
  if (import.meta.hot)
    import.meta.hot.send('yak-map-pos', data)
}

const map = shallowRef<InstanceType<typeof YakMap>>()
const totalStops = computed(() => map.value?.stops || 1)

const { isActive: isPlaying, pause, resume } = useIntervalFn(() => {
  if (query.mode !== 'steps') {
    pause()
    return
  }
  const current = +query.clicks || 1
  if (current < totalStops.value) {
    next(false)
  }
  else if (isLooping.value) {
    query.clicks = 1
  }
  else {
    pause()
  }
}, STEP_INTERVAL_MS, { immediate: false })

function restartTimerIfPlaying() {
  if (isPlaying.value) {
    pause()
    resume()
  }
}

function next(fromUser = true) {
  map.value?.next()
  if (fromUser)
    restartTimerIfPlaying()
}

function prev(fromUser = true) {
  map.value?.prev()
  if (fromUser)
    restartTimerIfPlaying()
}

function startAutoTour() {
  if (query.mode !== 'steps' || +query.clicks >= totalStops.value)
    query.clicks = 1
  query.mode = 'steps'
  pause()
  resume()
}

function togglePlay() {
  if (isPlaying.value) {
    pause()
  }
  else {
    if (+query.clicks >= totalStops.value)
      query.clicks = 1
    resume()
  }
}

function showFullGraph() {
  pause()
  query.mode = 'all'
}

watch(() => query.mode, (mode) => {
  if (mode !== 'steps')
    pause()
})

onKeyStroke('ArrowRight', () => next())
onKeyStroke('ArrowLeft', () => prev())
onKeyStroke(' ', (e) => {
  if (query.mode === 'steps') {
    e.preventDefault()
    togglePlay()
  }
  else {
    next()
  }
})
</script>

<template>
  <div h-screen w-screen flex>
    <YakMap
      ref="map"
      v-model:clicks="query.clicks"
      :is-editing="isEditing"
      :is-dark="isDark"
      :show-secondary="query.secondary"
      :mode="query.mode"
      @edit="onEdit"
    />
    <div flex="~ items-center gap-3" fixed left-0 top-0 rounded-br-2rem p5 backdrop-blur-md>
      <div text-5xl>
        🐃
      </div>
      <div flex="~ col">
        <a href="https://tuquet.com" text-sm op50 hover:underline target="_blank">Nguyen Dinh Tu's</a>
        <a text-2xl href="https://github.com/tuquet/yak-map" target="_blank" hover:underline>
          Yak Map
        </a>
        <span text-xs op50>Operon Local-First Architecture</span>
      </div>
    </div>
    <div v-if="!query.embedded" flex="~ items-center gap-0.5" fixed right-4 top-4 rounded-1rem p2 text-gray backdrop-blur-md>
      <button rounded-xl p3 text-xl hover:bg-gray:10 @click="query.secondary = !query.secondary">
        <div :class="query.secondary ? 'i-ph-circles-three-plus-duotone' : 'i-ph-circles-three-duotone'" />
      </button>
      <button rounded-xl p3 text-xl hover:bg-gray:10 @click="toggleDark()">
        <div i-ph-sun-duotone dark:i-ph-moon-duotone />
      </button>
    </div>
    <div v-if="!query.embedded" flex="~ items-center gap-1" fixed bottom-4 right-4 z-100 border="1 gray/15" rounded-1rem bg="white/80 dark:neutral-950/80" p1.5 text-gray shadow-lg backdrop-blur-md>
      <template v-if="query.mode === 'steps'">
        <button
          rounded-xl p2.5 hover:bg-gray:10 flex="~ items-center gap-1.5"
          :class="isPlaying ? 'text-teal-500 bg-teal:10' : ''"
          :title="isPlaying ? 'Pause auto-play (3s)' : 'Auto-play every 3s'"
          @click="togglePlay()"
        >
          <div :class="isPlaying ? 'i-ph-pause-duotone' : 'i-ph-play-duotone'" />
          <span text-xs font-medium>{{ isPlaying ? 'Pause' : 'Play' }}</span>
        </button>
        <button rounded-xl p2.5 hover:bg-gray:10 title="Previous step" @click="prev()">
          <div i-ph-arrow-left-duotone />
        </button>
        <span px-1.5 text-xs font-mono tabular-nums op75>
          {{ query.clicks }} / {{ totalStops }}
        </span>
        <button rounded-xl p2.5 hover:bg-gray:10 title="Next step" @click="next()">
          <div i-ph-arrow-right-duotone />
        </button>
        <button
          rounded-xl p2.5 hover:bg-gray:10 flex="~ items-center gap-1"
          :class="isLooping ? 'text-teal-500 bg-teal:10' : 'op50'"
          :title="isLooping ? 'Loop enabled (wraps to step 1)' : 'Loop disabled'"
          @click="isLooping = !isLooping"
        >
          <div i-ph-repeat-duotone />
        </button>
        <div border="l gray/15" mx1 h-20px w-1px />
        <button rounded-xl p2.5 pr3.5 hover:bg-gray:10 flex="~ items-center gap-1.5" @click="showFullGraph()">
          <div i-ph-graph-duotone />
          <span text-xs font-medium>Full graph</span>
        </button>
      </template>
      <template v-else>
        <button
          rounded-xl bg-teal:10 p2.5 pr3.5 text-teal-500 hover:bg-teal:20 flex="~ items-center gap-1.5"
          title="Auto-play tour from step 1 every 3s"
          @click="startAutoTour()"
        >
          <div i-ph-play-duotone />
          <span text-xs font-medium>Auto play (3s)</span>
        </button>
        <button
          rounded-xl bg-gray:5 p2.5 pr3.5 hover:bg-gray:10 flex="~ items-center gap-1.5"
          @click="query.mode = 'steps'; query.clicks = 1"
        >
          <div i-ph-arrow-right-duotone />
          <span text-xs font-medium>Steps</span>
        </button>
      </template>
    </div>
    <div v-if="query.mode === 'steps'" fixed bottom-0 left-0 right-0 z-100>
      <div h-2px bg-teal transition-all duration-500 ease-out :style="{ width: `${+query.clicks / totalStops * 100}%` }" />
    </div>
  </div>
</template>

<style>
.dark,
.dark body {
  color-scheme: dark;
  background: #050505;
}
</style>
