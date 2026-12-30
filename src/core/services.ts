import { STORAGE_KEYS } from '../config/gameConfig';
import { AudioManager } from '../systems/AudioManager';
import { ScoreManager } from '../systems/ScoreManager';
import { SkinManager } from '../systems/SkinManager';
import { StudySession } from '../systems/StudySession';
import { GameStateMachine } from './gameState';
import { STUDY_MODE } from './studyBridge';
import { Viewport } from './viewport';

/** Application-lifetime objects shared by every scene. */
export const gameState = new GameStateMachine();
export const scores = new ScoreManager(STUDY_MODE ? STORAGE_KEYS.studyBestScore : STORAGE_KEYS.bestScore);
export const skins = new SkinManager();
export const audio = new AudioManager();
export const viewport = new Viewport();
/** Null in the arcade game. */
export const study = STUDY_MODE ? new StudySession() : null;
