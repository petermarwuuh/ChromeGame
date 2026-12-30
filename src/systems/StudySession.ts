import { STUDY } from '../config/gameConfig';
import { sendToParent, type QuestionReason } from '../core/studyBridge';

/** 'skipped' means the host had no question, or never replied. */
export type QuestionOutcome = 'correct' | 'wrong' | 'skipped';

interface PendingQuestion {
  readonly requestId: string;
  readonly reason: QuestionReason;
  readonly askedAt: number;
}

export interface QuestionResult {
  readonly reason: QuestionReason;
  readonly outcome: QuestionOutcome;
}

/** Decides when a study run owes a question, and matches replies to the one being asked. */
export class StudySession {
  private runId = '';
  private counter = 0;
  private zoneDue = false;
  /** Running time at the last question. */
  private lastAskedAt = 0;
  private reviveUsed = false;
  private pending: PendingQuestion | null = null;
  private result: QuestionResult | null = null;
  private countdown = 0;

  /** True from entering a zone that brings a question until it is asked. */
  get owesZoneQuestion(): boolean {
    return this.zoneDue;
  }

  get canRevive(): boolean {
    return !this.reviveUsed;
  }

  /** The answered question, while its countdown is showing. */
  get lastResult(): QuestionResult | null {
    return this.result;
  }

  /** The countdown number to show; 0 while waiting for an answer. */
  get beatsLeft(): number {
    return Math.ceil(this.countdown / STUDY.beatSeconds);
  }

  /** True when the host has been silent for so long that the player needs a way out. */
  get isStuck(): boolean {
    return this.pending !== null && performance.now() - this.pending.askedAt >= STUDY.replyTimeoutMs;
  }

  beginRun(): void {
    this.zoneDue = false;
    this.lastAskedAt = 0;
    this.reviveUsed = false;
    this.pending = null;
    this.result = null;
    this.countdown = 0;
    this.runId = this.nextId('run');
    sendToParent({ type: 'runStarted', runId: this.runId });
  }

  endRun(score: number, zone: number, cells: number, bestChain: number): void {
    this.pending = null;
    sendToParent({ type: 'runEnded', runId: this.runId, score, zone, cells, bestChain });
  }

  /** A new zone brings a question, unless the last one was only a short run ago. */
  enterZone(elapsed: number): void {
    if (elapsed - this.lastAskedAt >= STUDY.secondsBetween) this.zoneDue = true;
  }

  ask(reason: QuestionReason, elapsed: number): void {
    this.lastAskedAt = elapsed;
    // A revive also settles a zone question that was waiting, so two never come back to back.
    this.zoneDue = false;
    if (reason === 'revive') this.reviveUsed = true;
    this.result = null;
    this.countdown = 0;
    this.pending = { requestId: this.nextId('question'), reason, askedAt: performance.now() };
    sendToParent({ type: 'questionNeeded', requestId: this.pending.requestId, reason });
  }

  /** Settles the open question. Returns null for an unknown, repeated or late request id. */
  answer(requestId: string, outcome: QuestionOutcome): QuestionResult | null {
    return this.pending?.requestId === requestId ? this.settle(outcome) : null;
  }

  /** The player gave up waiting for the host. */
  skip(): QuestionResult | null {
    return this.isStuck ? this.settle('skipped') : null;
  }

  startCountdown(): void {
    this.countdown = STUDY.countdownBeats * STUDY.beatSeconds;
  }

  /** Returns true on the frame the countdown finishes. */
  tick(dt: number): boolean {
    if (this.countdown <= 0) return false;
    this.countdown = Math.max(0, this.countdown - dt);
    return this.countdown === 0;
  }

  private settle(outcome: QuestionOutcome): QuestionResult | null {
    if (!this.pending) return null;
    this.result = { reason: this.pending.reason, outcome };
    this.pending = null;
    return this.result;
  }

  /** The time keeps ids unique when the host reloads the game. */
  private nextId(prefix: string): string {
    this.counter++;
    return `${prefix}-${Date.now().toString(36)}-${this.counter}`;
  }
}
