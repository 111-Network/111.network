import type { MouseEvent } from "react"
import { DeviceChips } from "@/components/common/device-chips"
import { dispatchBoot } from "@/components/sections/layer-1/boot-store"
import { isDeviceId } from "@/lib/devices"

/**
 * The shared page-level <DeviceChips>, plus one thing only L1 needs: a chip
 * click (pointer, Space, or an arrow key, which Radix turns into a click)
 * starts a new typed run for the clicked chip's device. The capture phase runs
 * before the chip's own handler changes the device, so the run is armed for
 * that device first and the store's change then keeps it.
 */
export function DevicePicker() {
  const onClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    const chip = event.target instanceof Element ? event.target.closest('[role="radio"]') : null
    const device = chip?.getAttribute("value")
    if (isDeviceId(device)) dispatchBoot({ type: "run", device })
  }
  return (
    <div onClickCapture={onClickCapture}>
      <DeviceChips hideCaption />
    </div>
  )
}
