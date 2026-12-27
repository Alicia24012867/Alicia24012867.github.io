/** Something whose code is fetched once `begin` asks for it. `end` undoes it, begun or not. */
export function lazily<Code>(fetchCode: () => Promise<Code>, start: (code: Code) => () => void) {
  let begun = false;
  let gone = false;
  let stop: (() => void) | undefined;
  return {
    begin() {
      if (begun || gone) return;
      begun = true;
      fetchCode().then(
        (code) => {
          if (!gone) stop = start(code);
        },
        // Offline, it can be asked for again.
        () => (begun = false),
      );
    },
    end() {
      gone = true;
      stop?.();
    },
  };
}
