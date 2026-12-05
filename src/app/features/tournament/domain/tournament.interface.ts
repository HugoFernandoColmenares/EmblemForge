export type WinnerSide = 'izquierda' | 'derecha';
export type CuadroFormato = 'eliminacion' | 'doble' | 'grupos';

export interface TournamentMatch {
  id?: string;
  izquierda: string;
  derecha: string;
  ganador?: string;
  esExhibicion?: boolean;
}

export interface TournamentRound {
  nombre: string;
  combates: TournamentMatch[];
  esExhibicion?: boolean;
}

export interface Tournament {
  titulo: string;
  formato?: CuadroFormato;
  rondas: TournamentRound[];
}

export interface WinnerPick {
  readonly roundIndex: number;
  readonly matchIndex: number;
  readonly side: WinnerSide;
}
