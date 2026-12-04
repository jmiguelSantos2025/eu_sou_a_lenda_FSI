export interface StateDefinition<C> {
  enter?: (ctx: C) => void;
  update?: (ctx: C, dt: number) => void;
  exit?: (ctx: C) => void;
}

export class StateMachine<C, S extends string> {
  current: S;

  constructor(
    initial: S,
    private readonly states: Partial<Record<S, StateDefinition<C>>>,
    private readonly ctx: C,
  ) {
    this.current = initial;
    this.states[initial]?.enter?.(ctx);
  }

  transition(next: S): void {
    if (next === this.current) return;
    this.states[this.current]?.exit?.(this.ctx);
    this.current = next;
    this.states[next]?.enter?.(this.ctx);
  }

  update(dt: number): void {
    this.states[this.current]?.update?.(this.ctx, dt);
  }

  is(...states: S[]): boolean {
    return states.includes(this.current);
  }
}
