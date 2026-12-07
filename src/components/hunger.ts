export interface HungerConfig {
  max: number;
  drainPerSecond: number;
  starvationDamage: number;
  starvationInterval: number;
}

export class Hunger {
  current: number;
  private starvationTimer = 0;

  constructor(private readonly config: HungerConfig) {
    this.current = config.max;
  }

  get max(): number {
    return this.config.max;
  }

  get ratio(): number {
    return this.max <= 0 ? 0 : this.current / this.max;
  }

  get isEmpty(): boolean {
    return this.current <= 0;
  }

  tick(dt: number): number {
    if (dt <= 0) return 0;
    this.current = Math.max(0, this.current - this.config.drainPerSecond * dt);
    if (this.current > 0) {
      this.starvationTimer = 0;
      return 0;
    }

    this.starvationTimer += dt;
    let damage = 0;
    while (this.starvationTimer >= this.config.starvationInterval) {
      this.starvationTimer -= this.config.starvationInterval;
      damage += this.config.starvationDamage;
    }
    return damage;
  }

  eat(amount: number): number {
    if (amount <= 0) return 0;
    const before = this.current;
    this.current = Math.min(this.max, this.current + amount);
    this.starvationTimer = 0;
    return this.current - before;
  }

  reset(): void {
    this.current = this.max;
    this.starvationTimer = 0;
  }
}
