/** Software renderers draw 3D on the CPU: a spinning scene would be janky and
 * drain the battery, so those devices get the still version instead. */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render/i

function onMainThread(): boolean {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return !SOFTWARE.test(renderer)
  } catch {
    return false
  }
}

/** Resolves true when WebGL is drawn by a real graphics chip. Checks in a
 * worker where possible, so the page stays responsive meanwhile. */
export function hasGpuWebGL(): Promise<boolean> {
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') {
    return Promise.resolve(onMainThread())
  }
  return new Promise((resolve) => {
    let worker: Worker
    try {
      worker = new Worker(new URL('./gpu.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      resolve(onMainThread())
      return
    }
    const finish = (result: boolean) => {
      window.clearTimeout(timer)
      worker.terminate()
      resolve(result)
    }
    // Some browsers have WebGL but not in workers: ask the main thread then.
    const timer = window.setTimeout(() => finish(onMainThread()), 3000)
    worker.onmessage = (e: MessageEvent<{ webgl: boolean; renderer: string }>) => {
      finish(e.data.webgl ? !SOFTWARE.test(e.data.renderer) : onMainThread())
    }
    worker.onerror = () => finish(onMainThread())
    worker.postMessage(0)
  })
}
