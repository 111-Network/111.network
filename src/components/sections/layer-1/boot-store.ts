import { useSyncExternalStore } from "react"
import { INITIAL_BOOT, bootReducer, type BootAction, type BootState } from "@/components/sections/layer-1/model"
import { getCurrentDevice, subscribeDevice } from "@/lib/device-store"

// The L1 widget state (runs started, the run a click armed, taps made), shared
// by two islands: the device picker and the log pane. A module store, like
// "@/lib/device-store", because islands have no React tree in common.

let state: BootState = INITIAL_BOOT
let stopDevice: (() => void) | null = null
const listeners = new Set<() => void>()

/** Apply an action; subscribers hear only real changes. */
export function dispatchBoot(action: BootAction): void {
  const next = bootReducer(state, action)
  if (next === state) return
  state = next
  for (const listener of listeners) listener()
}

/**
 * Subscribe to the state. While anything listens, the store also hears every
 * change of the followed device, so a change no click asked for (?device= on
 * load, back/forward, another section) disarms typing and the log prints whole.
 */
export function subscribeBoot(listener: () => void): () => void {
  listeners.add(listener)
  stopDevice ??= subscribeDevice(() => dispatchBoot({ type: "device", device: getCurrentDevice() }))
  return () => {
    listeners.delete(listener)
    if (listeners.size > 0) return
    stopDevice?.()
    stopDevice = null
  }
}

/** The state right now. */
export function getBootState(): BootState {
  return state
}

const getServerSnapshot = (): BootState => INITIAL_BOOT

/** The L1 widget state; the initial one on the server and during hydration. */
export function useBootState(): BootState {
  return useSyncExternalStore(subscribeBoot, getBootState, getServerSnapshot)
}
