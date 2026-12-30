import * as Phaser from 'phaser';

export const GameState = {
  Menu: 'MENU',
  Playing: 'PLAYING',
  Paused: 'PAUSED',
  /** Study mode only: the host page is asking a question. */
  Question: 'QUESTION',
  GameOver: 'GAME_OVER',
} as const;

export type GameState = (typeof GameState)[keyof typeof GameState];

type ChangeListener = (next: GameState, previous: GameState) => void;

const ALLOWED: Record<GameState, readonly GameState[]> = {
  MENU: ['PLAYING'],
  PLAYING: ['PAUSED', 'QUESTION', 'GAME_OVER'],
  PAUSED: ['PLAYING', 'MENU'],
  QUESTION: ['PLAYING', 'GAME_OVER'],
  GAME_OVER: ['PLAYING', 'MENU'],
};

/**
 * Single source of truth for what the game is doing. Requests that make no
 * sense in the current state (e.g. a double-clicked PLAY) are ignored.
 */
export class GameStateMachine {
  private readonly events = new Phaser.Events.EventEmitter();
  private state: GameState = GameState.Menu;
  private enteredAt = 0;

  get current(): GameState {
    return this.state;
  }

  get msInState(): number {
    return performance.now() - this.enteredAt;
  }

  is(state: GameState): boolean {
    return this.state === state;
  }

  transition(next: GameState): boolean {
    if (!ALLOWED[this.state].includes(next)) return false;
    const previous = this.state;
    this.state = next;
    this.enteredAt = performance.now();
    this.events.emit('change', next, previous);
    return true;
  }

  /** Subscribes to changes and returns the matching unsubscribe function. */
  onChange(listener: ChangeListener): () => void {
    this.events.on('change', listener);
    return () => this.events.off('change', listener);
  }
}
