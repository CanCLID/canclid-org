type TapCallbacks = {
  isMapTarget: (event: PointerEvent) => boolean;
  select: (event: PointerEvent) => void;
  clear: () => void;
};

// Recognize a released finger/pen without taking native scrolling or pinch zoom away.
// A gesture that moved too far stays cancelled even if it returns to its starting point.
export function bindTapSelection(target: EventTarget, callbacks: TapCallbacks) {
  const pointers = new Set<number>();
  let start: { id: number; x: number; y: number; time: number } | null = null;
  const cancel = () => {
    start = null;
    callbacks.clear();
  };
  const moved = (event: PointerEvent) => start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10;
  target.addEventListener('pointerdown', ((event: PointerEvent) => {
    cancel();
    if (event.pointerType === 'mouse') return;
    pointers.add(event.pointerId);
    if (pointers.size !== 1 || event.isPrimary === false || event.button !== 0 || !callbacks.isMapTarget(event)) return;
    start = { id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp };
  }) as EventListener, { passive: true });
  target.addEventListener('pointermove', ((event: PointerEvent) => {
    if (start?.id === event.pointerId && moved(event)) cancel();
  }) as EventListener, { passive: true });
  target.addEventListener('pointerup', ((event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (start?.id !== event.pointerId) return;
    const tapped = !pointers.size && !moved(event) && event.timeStamp - start.time <= 500 && callbacks.isMapTarget(event);
    start = null;
    if (tapped) callbacks.select(event);
  }) as EventListener, { passive: true });
  target.addEventListener('pointercancel', ((event: PointerEvent) => {
    pointers.delete(event.pointerId);
    cancel();
  }) as EventListener, { passive: true });
  // Capture also sees scrolling inside an expanded chapter sheet.
  target.addEventListener('scroll', cancel, { passive: true, capture: true });
  target.addEventListener('resize', cancel, { passive: true });
  target.addEventListener('blur', () => {
    pointers.clear();
    cancel();
  });
  // Hidden pages or a mode switch may never receive the old pointer's release.
  return () => {
    pointers.clear();
    cancel();
  };
}
