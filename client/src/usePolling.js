import { useEffect } from "react";

// Runs `task` now, then again every `delay` milliseconds
export function usePolling(task, delay) {
  useEffect(() => {
    let stopped = false;
    let timer;

    async function loop() {
      try {
        await task(() => stopped);
      } catch (err) {
        console.error(err);
      }
      // Wait for one request to finish before planning the next
      if (!stopped) timer = setTimeout(loop, delay);
    }
    loop();

    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [task, delay]);
}