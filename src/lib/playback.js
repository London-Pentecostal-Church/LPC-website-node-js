// The video player on the current page, so a service can carry on in the mini
// player. A player is { id, title, read(), pause() }; read() gives
// { title, time, watching }, where watching means playing with sound.
let current = null;
let carryOver = null;
const listeners = new Set();
const announce = () => listeners.forEach((listener) => listener());

export function registerPlayer(player) {
  current = player;
  announce();
  return () => {
    const state = player.read();
    carryOver = state.watching ? { id: player.id, title: state.title, start: state.time } : null;
    if (current === player) current = null;
    announce();
  };
}

export function subscribePlayer(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getPlayer = () => current;

/** What was playing on the page just left, once. */
export function takeCarryOver() {
  const video = carryOver;
  carryOver = null;
  return video;
}
