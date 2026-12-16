// Kept apart from stage.ts so this check doesn't pull three.js into the main bundle.
/** True if this browser can start WebGL at all. */
export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

let slow: boolean | null = null
/** True when WebGL runs in software (SwiftShader, llvmpipe, Microsoft Basic
 * Render). There every frame costs the main thread, so scenes draw one still
 * frame and redraw only when the visitor interacts. */
export function softwareGL(): boolean {
  if (slow !== null) return slow
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return (slow = true)
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    slow = /swiftshader|llvmpipe|softpipe|basic render|software/i.test(name)
  } catch {
    slow = false
  }
  return slow
}
