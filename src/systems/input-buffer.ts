export class InputBuffer {
  private remaining = 0;

  press(duration: number): void {
    this.remaining = Math.max(this.remaining, duration);
  }

  tick(dt: number): void {
    this.remaining = Math.max(0, this.remaining - dt);
  }

  tryConsume(action: () => boolean): boolean {
    if (this.remaining <= 0) return false;
    if (!action()) return false;
    this.remaining = 0;
    return true;
  }

  get active(): boolean {
    return this.remaining > 0;
  }

  get time(): number {
    return this.remaining;
  }
}
