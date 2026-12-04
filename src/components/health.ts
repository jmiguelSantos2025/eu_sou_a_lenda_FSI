export class Health {
  current: number;

  constructor(public readonly max: number) {
    this.current = max;
  }

  get isDead(): boolean {
    return this.current <= 0;
  }

  get ratio(): number {
    return this.max <= 0 ? 0 : this.current / this.max;
  }

  damage(amount: number): number {
    if (amount <= 0 || this.isDead) return 0;
    const before = this.current;
    this.current = Math.max(0, this.current - amount);
    return before - this.current;
  }

  heal(amount: number): number {
    if (amount <= 0 || this.isDead) return 0;
    const before = this.current;
    this.current = Math.min(this.max, this.current + amount);
    return this.current - before;
  }

  reset(): void {
    this.current = this.max;
  }
}
