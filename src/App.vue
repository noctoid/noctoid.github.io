<script setup lang="ts">
import { onUnmounted, ref } from 'vue'
import { TASKBAR_HEIGHT, openBrowser, openExplorer, openGame, openMyComputer, openPhotography, windowsState } from '@/lib/windows'
import WindowFrame from '@/components/WindowFrame.vue'
import Taskbar from '@/components/Taskbar.vue'
import WordPad from '@/components/WordPad.vue'
import ArticleListView from '@/views/ArticleListView.vue'
import PhotographyView from '@/views/PhotographyView.vue'
import PhotobookView from '@/views/PhotobookView.vue'
import FileExplorerView from '@/views/FileExplorerView.vue'
import ImageViewerView from '@/views/ImageViewerView.vue'
import BrowserView from '@/views/BrowserView.vue'
import GameView from '@/views/GameView.vue'
import DesktopIcon from '@/components/DesktopIcon.vue'
import SuitcaseIcon from '@/components/SuitcaseIcon.vue'
import CameraIcon from '@/components/CameraIcon.vue'
import ComputerIcon from '@/components/ComputerIcon.vue'
import BrowserIcon from '@/components/BrowserIcon.vue'
import GameIcon from '@/components/GameIcon.vue'

const selectedIcon = ref<string | null>(null)
 type PowerState = 'on' | 'blanking' | 'shutting-down' | 'off' | 'warming-up'
const powerState = ref<PowerState>('on')
let powerTimer: ReturnType<typeof setTimeout> | undefined

function togglePower() {
  if (powerState.value === 'on') {
    powerState.value = 'blanking'
    powerTimer = setTimeout(() => {
      powerState.value = 'shutting-down'
      powerTimer = setTimeout(() => {
        powerState.value = 'off'
      }, 420)
    }, 180)
  } else if (powerState.value === 'off') {
    powerState.value = 'warming-up'
    powerTimer = setTimeout(() => {
      powerState.value = 'on'
    }, 1500)
  }
}

onUnmounted(() => clearTimeout(powerTimer))

function selectIcon(name: string) {
  selectedIcon.value = name
}
</script>

<template>
  <div class="crt-monitor" :class="`power-${powerState}`">
    <button
      class="crt-power-button"
      type="button"
      :aria-pressed="powerState === 'on'"
      :aria-label="powerState === 'on' || powerState === 'blanking' || powerState === 'shutting-down' ? 'Turn monitor off' : 'Turn monitor on'"
      :disabled="powerState === 'blanking' || powerState === 'shutting-down' || powerState === 'warming-up'"
      @click="togglePower"
    >
      <svg viewBox="0 0 24 24" focusable="false">
        <path d="M12 3v8" />
        <path d="M7.1 6.7a8 8 0 1 0 9.8 0" />
      </svg>
    </button>
    <div class="crt-screen">
      <div class="desktop" :inert="powerState !== 'on'" :aria-hidden="powerState !== 'on'">
        <div class="desktop-icons" :style="{ bottom: `${TASKBAR_HEIGHT}px` }">
          <DesktopIcon
            label="My Computer"
            :selected="selectedIcon === 'My Computer'"
            @select="selectIcon('My Computer')"
            @open="openMyComputer"
          >
            <ComputerIcon class="desktop-icon-img" />
          </DesktopIcon>
          <DesktopIcon
            label="Internet Explorer"
            :selected="selectedIcon === 'Internet Explorer'"
            @select="selectIcon('Internet Explorer')"
            @open="openBrowser"
          >
            <BrowserIcon class="desktop-icon-img" />
          </DesktopIcon>
          <DesktopIcon
            label="Blogs"
            :selected="selectedIcon === 'Blogs'"
            @select="selectIcon('Blogs')"
            @open="openExplorer"
          >
            <SuitcaseIcon class="desktop-icon-img" />
          </DesktopIcon>
          <DesktopIcon
            label="Photography"
            :selected="selectedIcon === 'Photography'"
            @select="selectIcon('Photography')"
            @open="openPhotography"
          >
            <CameraIcon class="desktop-icon-img" />
          </DesktopIcon>
          <DesktopIcon
            label="Freedoom"
            :selected="selectedIcon === 'Freedoom'"
            @select="selectIcon('Freedoom')"
            @open="openGame"
          >
            <GameIcon class="desktop-icon-img" />
          </DesktopIcon>
        </div>

        <WindowFrame v-for="win in windowsState.windows" :key="win.id" :win="win">
          <ArticleListView v-if="win.kind === 'explorer'" />
          <WordPad v-else-if="win.kind === 'article'" :slug="win.slug!" />
          <PhotographyView v-else-if="win.kind === 'photos'" />
          <PhotobookView v-else-if="win.kind === 'photobook'" :slug="win.slug!" />
          <FileExplorerView v-else-if="win.kind === 'computer'" />
          <ImageViewerView v-else-if="win.kind === 'image'" :slug="win.slug!" />
          <BrowserView v-else-if="win.kind === 'browser'" />
          <GameView v-else-if="win.kind === 'game'" :window-id="win.id" :powered="powerState === 'on'" />
        </WindowFrame>

        <Taskbar />
      </div>
      <div v-if="powerState === 'shutting-down'" class="crt-power-effect shutting-down" aria-hidden="true"></div>
    </div>
  </div>
</template>
