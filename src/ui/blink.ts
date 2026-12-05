export function blinkVisible(elapsed: number, interval = 0.45): boolean {
  return Math.floor(elapsed / interval) % 2 === 0;
}
