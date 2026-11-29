// Runs off the main thread: creates a throwaway WebGL context and reports
// which renderer drew it, so the page never stalls while checking.
type Scope = { onmessage: (() => void) | null; postMessage: (message: unknown) => void }
const scope = self as unknown as Scope

scope.onmessage = () => {
  try {
    const canvas = new OffscreenCanvas(1, 1)
    const gl = (canvas.getContext('webgl2') || canvas.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) {
      scope.postMessage({ webgl: false, renderer: '' })
      return
    }
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    scope.postMessage({ webgl: true, renderer })
  } catch {
    scope.postMessage({ webgl: false, renderer: '' })
  }
}
