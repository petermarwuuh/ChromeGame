import { AudioManager } from '../systems/AudioManager';
import { ScoreManager } from '../systems/ScoreManager';
import { SkinManager } from '../systems/SkinManager';
import { GameStateMachine } from './gameState';
import { Viewport } from './viewport';

/** Application-lifetime objects shared by every scene. */
export const gameState = new GameStateMachine();
export const scores = new ScoreManager();
export const skins = new SkinManager();
export const audio = new AudioManager();
export const viewport = new Viewport();
