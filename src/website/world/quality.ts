// Sharp where the phone can keep up, softer where it can't.
const FLOOR = 0.8
const cap = () => Math.min(devicePixelRatio, innerWidth < 700 ? 1.6 : 1.8)

export function createQuality() {
  let share = 1
  let slow = 0
  let frames = 0
  let total = 0
  let before = 0
  let fixed = false
  const quality = {
    get ratio() {
      return Math.min(cap(), Math.max(FLOOR, cap() * share))
    },
    /** Shadows can move at half speed once the picture is already softened. */
    get easy() {
      return quality.ratio < 1 && share < 1
    },
    /** True when the resolution has to change. */
    step(seconds: number) {
      frames++
      total += seconds
      if (frames > 30 && seconds > 0.032) slow++
      else slow = Math.max(0, slow - 0.5)
      if (fixed || slow <= 45) return false
      const average = total / frames
      before ||= average
      slow = frames = total = 0
      if (quality.ratio > FLOOR) share *= 0.75
      else {
        // Low-power modes hold every page at 30 frames a second. If fewer
        // pixels didn't help, take them back.
        fixed = true
        if (average < before * 0.9) return false
        share = 1
      }
      return true
    },
  }
  return quality
}
