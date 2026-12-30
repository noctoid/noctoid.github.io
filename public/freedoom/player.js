const canvas = document.querySelector('#canvas')
const boot = document.querySelector('#boot')
const button = document.querySelector('#boot-btn')
const status = document.querySelector('#status')
const pauseOverlay = document.querySelector('#pause-overlay')
const errorOverlay = document.querySelector('#error-overlay')
const controls = document.querySelector('#controls')

let ready = false
let running = false
let visible = false
let wadData
let cfgData

function showError(error) {
  errorOverlay.textContent = String(error)
  errorOverlay.hidden = false
  status.textContent = 'Unable to start Freedoom.'
}

function resumeGame() {
  if (!running || !visible) return
  if (typeof Browser !== 'undefined' && !Browser.mainLoop.running && Browser.mainLoop.func) Module.resumeMainLoop()
  pauseOverlay.hidden = true
  controls.hidden = false
  canvas.focus()
}

function launchGame() {
  if (!ready || running) return
  button.disabled = true
  status.textContent = 'Starting Freedoom…'
  try {
    window.callMain(Module.arguments)
    running = true
    boot.hidden = true
    controls.hidden = false
    canvas.focus()
  } catch (error) {
    button.disabled = false
    showError(`Unable to start Freedoom: ${error}`)
  }
}

async function loadAssets() {
  try {
    status.textContent = 'Loading local Freedoom data…'
    const [wad, cfg] = await Promise.all([
      fetch('./wads/freedoom1.wad').then(response => {
        if (!response.ok) throw new Error(`Freedoom WAD failed: ${response.status}`)
        return response.arrayBuffer()
      }),
      fetch('./engine/default.cfg').then(response => {
        if (!response.ok) throw new Error(`Engine config failed: ${response.status}`)
        return response.arrayBuffer()
      }),
    ])
    wadData = new Uint8Array(wad)
    cfgData = new Uint8Array(cfg)

    window.Module = {
      canvas,
      noInitialRun: true,
      arguments: ['-iwad', 'freedoom1.wad', '-window', '-nogui', '-nomusic', '-config', 'default.cfg'],
      locateFile: name => name.endsWith('.wasm') ? './engine/chocolate-doom.wasm' : `./engine/${name}`,
      preRun: [() => {
        Module.FS.createDataFile('/', 'freedoom1.wad', wadData, true, true, true)
        Module.FS.createDataFile('/', 'default.cfg', cfgData, true, true, true)
      }],
      setStatus: text => { if (text) status.textContent = String(text).replace(/<[^>]*>/g, '') },
      print: text => console.info('[Freedoom]', text),
      printErr: text => console.error('[Freedoom]', text),
      onAbort: showError,
      onRuntimeInitialized() {
        try {
          window.callMain(Module.arguments)
          running = true
          boot.hidden = true
          controls.hidden = false
          canvas.focus()
          status.textContent = 'Freedoom is running.'
        } catch (error) {
          showError(`Unable to start Freedoom: ${error}`)
        }
        ready = true
        button.disabled = false
        button.textContent = 'START GAME'
        window.parent.postMessage({ type: 'crt-game-ready' }, location.origin)
      },
    }
    const script = document.createElement('script')
    script.src = './engine/chocolate-doom.js'
    script.onerror = () => showError('Engine download failed.')
    document.body.append(script)
  } catch (error) {
    showError(error)
  }
}

button.addEventListener('click', launchGame)

const keyMap = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Space: 32, Control: 17, Shift: 16 }
function emitKey(type, code) {
  const keyCode = keyMap[code]
  if (!keyCode) return
  const event = new KeyboardEvent(type, { code, bubbles: true, cancelable: true, keyCode, which: keyCode })
  Object.defineProperty(event, 'keyCode', { value: keyCode })
  Object.defineProperty(event, 'which', { value: keyCode })
  canvas.dispatchEvent(event)
  document.dispatchEvent(event)
}

for (const control of controls.querySelectorAll('[data-key]')) {
  let down = false
  const release = event => {
    event.preventDefault()
    if (!down) return
    down = false
    control.classList.remove('on')
    emitKey('keyup', control.dataset.key)
  }
  control.addEventListener('pointerdown', event => {
    event.preventDefault()
    if (!running || down) return
    down = true
    control.classList.add('on')
    control.setPointerCapture?.(event.pointerId)
    emitKey('keydown', control.dataset.key)
  })
  control.addEventListener('pointerup', release)
  control.addEventListener('pointercancel', release)
  control.addEventListener('lostpointercapture', release)
}

window.addEventListener('keydown', event => {
  if (running && visible && (keyMap[event.code] || event.code === 'Tab')) event.preventDefault()
})
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin) return
  if (event.data?.type === 'crt-game-pause') {
    visible = false
    if (running && Browser.mainLoop.running) Module.pauseMainLoop()
    if (running) {
      pauseOverlay.hidden = false
      controls.hidden = true
    }
  }
  if (event.data?.type === 'crt-game-resume') {
    visible = true
    if (running) resumeGame()
  }
})

document.addEventListener('keydown', event => {
  if (visible && running && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault()
})
window.addEventListener('blur', () => {
  if (running && Browser.mainLoop.running) {
    Module.pauseMainLoop()
    pauseOverlay.hidden = false
  }
})
window.addEventListener('focus', resumeGame)
pauseOverlay.addEventListener('click', resumeGame)

document.addEventListener('visibilitychange', () => {
  if (document.hidden && running) {
    Module.pauseMainLoop()
    pauseOverlay.hidden = false
    controls.hidden = true
  }
})

loadAssets()
