// A phone can fire 120 or 144 animation callbacks per second. Render an
// entire sea frame only when the next one will be visible long enough.
// Keep the display's cadence (e.g. 60 on 120 Hz and 48 on 144 Hz).
// Journey time, music, controls and the DOM run on the original clock.
export function voyageInterval(){
  return matchMedia('(pointer: coarse)').matches?1000/60-.96:0;
}
