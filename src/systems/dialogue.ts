export class DialogueController {
  private lines: string[] = [];
  private cursor = 0;
  private activeValue = false;

  start(lines: readonly string[]): void {
    this.lines = [...lines];
    this.cursor = 0;
    this.activeValue = this.lines.length > 0;
  }

  get active(): boolean {
    return this.activeValue;
  }

  get line(): string {
    return this.lines[this.cursor] ?? '';
  }

  get isLast(): boolean {
    return this.cursor >= this.lines.length - 1;
  }

  advance(): boolean {
    if (!this.activeValue) return false;
    if (this.isLast) {
      this.activeValue = false;
      return false;
    }
    this.cursor++;
    return true;
  }

  reset(): void {
    this.lines = [];
    this.cursor = 0;
    this.activeValue = false;
  }
}
