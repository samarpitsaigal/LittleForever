// Reference-counted body scroll lock so overlapping overlays/transitions
// never restore a stale "hidden" value onto the next screen.
let lockCount = 0
let prevOverflow = ''
let prevOverscroll = ''

export function lockBodyScroll() {
  if (typeof document === 'undefined') return () => {}

  if (lockCount === 0) {
    prevOverflow = document.body.style.overflow
    prevOverscroll = document.body.style.overscrollBehavior
    document.body.style.overflow = 'hidden'
    document.body.style.overscrollBehavior = 'none'
  }
  lockCount += 1

  let released = false
  return () => {
    if (released) return
    released = true
    lockCount = Math.max(0, lockCount - 1)
    if (lockCount === 0) {
      document.body.style.overflow = prevOverflow
      document.body.style.overscrollBehavior = prevOverscroll
    }
  }
}
