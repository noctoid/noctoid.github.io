<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { closeWindow, windowsState } from '@/lib/windows'
const props = defineProps<{ windowId: string; powered?: boolean }>()
const playing = ref(false)
const player = ref<HTMLIFrameElement | null>(null)
const gameOrigin = window.location.origin
let frameReady = false

function startGame() {
  if (playing.value) return
  playing.value = true
  frameReady = false
}

function onFrameLoad() {
  frameReady = true
  syncGame()
}
function syncGame() {
  if (!frameReady) return
  const visible = props.powered !== false
    && windowsState.activeId === props.windowId
    && !windowsState.windows.find((win) => win.id === props.windowId)?.minimized
  player.value?.contentWindow?.postMessage({ type: visible ? 'crt-game-resume' : 'crt-game-pause' }, gameOrigin)
}

watch(() => [props.powered, windowsState.activeId, windowsState.windows.find((win) => win.id === props.windowId)?.minimized], syncGame)
onMounted(() => window.addEventListener('message', onPlayerReady))
onUnmounted(() => {
  window.removeEventListener('message', onPlayerReady)
  player.value?.contentWindow?.postMessage({ type: 'crt-game-pause' }, gameOrigin)
})

function onPlayerReady(event: MessageEvent) {
  if (event.origin !== gameOrigin || event.source !== player.value?.contentWindow || event.data?.type !== 'crt-game-ready') return
  frameReady = true
  syncGame()
}
</script>

<template>
  <section class="game-view" aria-label="Freedoom">
    <iframe v-if="playing" ref="player" class="doom-player" src="./freedoom/index.html" title="Freedoom: Phase 1" allow="autoplay" @load="onFrameLoad" />
    <template v-else>
      <svg class="landscape" viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true" shape-rendering="crispEdges">
      <circle cx="160" cy="135" r="49" fill="#ffc46a" />
      <path fill="#b23e34" d="M0 92h17v9h9v12h10v5h27v-6h15v8h8v8h28v9h26v4h35v-8h21v-8h39v-11h14v-8h30v-9h22V87h19v113H0z" />
      <path fill="#542238" d="M0 76h10v9h15v28h17v12h16v7h32v-6h6v-18h4V98h2v10h4v23h16v10h28v7h28v-4h39v-18h8v-14h9v-7h2v7h9v16h17v-12h24V91h12V74h22v126H0z" />
      <path fill="#180f21" d="M0 106h14v13h11v7h11v8h17v9h31v7h26v5h15v4h27v4h29v-7h27v-5h18v-7h18v-7h22v-10h15v-19h9v-8h14V84h16v116H0z" />
      <path fill="#ff783e" d="M100 161h49v3h40v3h-24v4h-29v4h37v5h28v7h-66v6h16v7H84v-10h22v-6h58v-3h-47v-8h9v-4h26v-3h-52z" />
    </svg>
    <h1>Freedoom</h1>
    <nav aria-label="Freedoom menu">
      <button type="button" @click="startGame">Play</button>
      <a href="https://freedoom.github.io/download.html" target="_blank" rel="noopener noreferrer">Freedoom site and download</a>
      <a href="./freedoom/FREEDOOM-COPYING.txt" target="_blank" rel="noopener noreferrer">Game data license</a>
      <a href="./freedoom/CHOCOLATE-DOOM-LICENSE.txt" target="_blank" rel="noopener noreferrer">Engine license</a>
      <a href="./freedoom/FREEDOOM-CREDITS.txt" target="_blank" rel="noopener noreferrer">Game credits</a>
      <button type="button" @click="closeWindow(windowId)">Exit</button>
    </nav>
    </template>
  </section>
</template>

<style scoped>
.game-view {
  position: relative;
  isolation: isolate;
  flex: 1;
  display: grid;
  justify-items: center;
  align-content: center;
  container-type: size;
  gap: 6%;
  background: linear-gradient(#170e20 4%, #702136 42%, #f77938 68%);
  font-family: 'Courier New', monospace;
  text-transform: uppercase;
}

.doom-player {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 150%;
  height: 150%;
  border: 0;
  background: #000;
  transform: scale(0.666667);
  transform-origin: top left;
}
.landscape {
  position: absolute;
  bottom: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}

h1 {
  margin: 0;
  color: #ffda84;
  font: 900 64px/1 'Arial Black', Arial, sans-serif;
  transform: skew(-7deg);
  text-shadow: 0 2px #e97831, 0 4px #b03023, 0 6px #280e16, 3px 8px #280e16;
}

nav {
  display: grid;
  justify-items: center;
}

.game-view nav > * {
  background: none;
  border: 0;
  padding: 5px 12px;
  box-shadow: none;
  font: bold 18px/1.2 'Courier New', monospace;
  text-transform: uppercase;
  color: #fff8db;
  text-shadow: 1px 2px #160d16, -1px -1px #160d16, 0 0 5px #160d16;
  text-decoration: none;
  cursor: pointer;
}

nav > :is(:hover, :focus-visible) {
  color: #ffea69;
  background: #170e20db;
  outline: 1px solid #ffbf63;
}

@container (max-width: 450px) or (max-height: 245px) {
  h1 { font-size: 36px; }
  .game-view nav > * { font-size: 14px; }
}
</style>
