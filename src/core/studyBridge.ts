/**
 * The link between the game and the page that hosts it in study mode.
 * The host draws the questions; the game only asks for them and reacts.
 */

/** Study mode needs a host page, so opening the link directly gives the arcade game. */
export const STUDY_MODE =
  window.parent !== window && new URLSearchParams(window.location.search).get('mode') === 'study';

export type QuestionReason = 'zone' | 'revive';

export type GameMessage =
  | { readonly type: 'ready' }
  | { readonly type: 'runStarted'; readonly runId: string }
  | { readonly type: 'questionNeeded'; readonly requestId: string; readonly reason: QuestionReason }
  | {
      readonly type: 'runEnded';
      readonly runId: string;
      readonly score: number;
      readonly zone: number;
      readonly cells: number;
      readonly bestChain: number;
    };

export type ParentMessage =
  | { readonly type: 'start' }
  | { readonly type: 'answered'; readonly requestId: string; readonly correct: boolean }
  | { readonly type: 'noQuestion'; readonly requestId: string }
  | { readonly type: 'setMuted'; readonly muted: boolean };

/** Returns a well-formed message, or null for anything else. */
function parseParentMessage(data: unknown): ParentMessage | null {
  if (typeof data !== 'object' || data === null) return null;
  const { type, requestId, correct, muted } = data as Record<string, unknown>;
  switch (type) {
    case 'start':
      return { type };
    case 'answered':
      return typeof requestId === 'string' && typeof correct === 'boolean' ? { type, requestId, correct } : null;
    case 'noQuestion':
      return typeof requestId === 'string' ? { type, requestId } : null;
    case 'setMuted':
      return typeof muted === 'boolean' ? { type, muted } : null;
    default:
      return null;
  }
}

export function sendToParent(message: GameMessage): void {
  window.parent.postMessage(message, window.location.origin);
}

/** Listens to the host page only, and returns the matching unsubscribe function. */
export function listenToParent(listener: (message: ParentMessage) => void): () => void {
  const handle = (event: MessageEvent<unknown>): void => {
    if (event.source !== window.parent || event.origin !== window.location.origin) return;
    const message = parseParentMessage(event.data);
    if (message) listener(message);
  };
  window.addEventListener('message', handle);
  return () => window.removeEventListener('message', handle);
}
