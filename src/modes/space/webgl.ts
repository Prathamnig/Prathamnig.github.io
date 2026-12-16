// Kept apart from scene.ts so checking for WebGL doesn't pull in three.js.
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
