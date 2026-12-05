export type OverlayStyle = 'arcade' | 'manuscript';
export type OverlayThemeId = 'arcade' | 'kof' | 'cyber' | 'fiore' | 'sepia';
export type OverlayBackdrop = 'checker' | 'dark' | 'parchment' | 'chroma' | 'clear';
export type OverlayPlayer = 'p1' | 'p2';

export interface OverlayPalette {
  readonly p1: string;
  readonly p2: string;
  readonly gold: string;
  readonly barStart: string;
  readonly barEnd: string;
}

export interface Scoreboard {
  readonly p1Name: string;
  readonly p2Name: string;
  readonly p1Points: number;
  readonly p2Points: number;
  readonly p1Health: number;
  readonly p2Health: number;
  readonly centerMain: string;
  readonly roundText: string;
  readonly showHealth: boolean;
  readonly pointsToWin: 5 | 7 | 10;
}

export interface OverlayViewPrefs {
  readonly visualStyle: OverlayStyle;
  readonly theme: OverlayThemeId;
  readonly backdrop: OverlayBackdrop;
  readonly p1Color: string;
  readonly p2Color: string;
  readonly goldColor: string;
  readonly barStart: string;
  readonly barEnd: string;
  readonly controlsHidden: boolean;
  readonly doubles: boolean;
  readonly timerBudgetMs: number;
  readonly timerRemainingMs: number;
  readonly timerRunning: boolean;
  readonly timerStartedAt: number | null;
}

export interface OverlayState extends Scoreboard, OverlayViewPrefs {}

export interface OverlayThemeOption {
  readonly id: OverlayThemeId;
  readonly label: string;
  readonly palette: OverlayPalette;
}

export interface OverlayBackdropOption {
  readonly id: OverlayBackdrop;
  readonly label: string;
}
