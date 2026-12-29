/** What language to answer in. The calls themselves have to be in English. */
export type Lang = 'en' | 'es' | 'fr' | 'it';
export type Department = 'talent' | 'hair and makeup' | 'wardrobe' | 'camera' | 'grip' | 'electric' | 'sound' | 'props' | 'locations' | 'transpo';
export interface Strip { id: number; status: 'new' | 'changed' | 'taken' | 'done' | 'dropped' | 'open'; kind: string; say: string; who: string | null; by: string | null; minutes: number | null; departments: string[] }
export interface SetState { name: string; say: string; means: string }
export interface Person { who: string; where: string }
export interface Term { term: string; means: string; group: string; say: string | null; also: string[] }
export interface Board { set: SetState | null; open: Strip[]; people: Person[] }
export interface Heard {
  corrected?: boolean;
  heard: string; speaker: string; at: string | null;
  /** Only when the call changed what the set is doing. */
  set: SetState | null;
  /** Only the things this call changed. */
  strips: Strip[];
  people: Person[];
  /** Set talk that isn't an order, explained. */
  note: { term: string; means: string } | null;
  /** A guess. It never changes the board. */
  maybe: string | null;
  /** Who the call mentions, when it didn't understand the rest. */
  about: string[];
}
export interface Report { takes: number; movedOn: number; firstRoll: string | null; lunch: string | null; backFromLunch: string | null; wrap: string | null; stillOpen: string[] }
export interface SayAgain {
  hear(text: string, options?: { speaker?: string; at?: string | null; plan?: boolean }): Heard;
  board(): Board;
  leave(): void;
  back(): { set: SetState | null; strips: Strip[]; people: Person[] } | null;
  readonly done: number;
  report(): Report;
}
export function sayAgain(options?: { crew?: string[]; cast?: string[]; department?: Department | null; lang?: Lang }): SayAgain;
export function explain(question: string): Term | null;
export function terms(): Term[];
export function draw(state: { board: Board; last?: Heard | null; done?: number; time?: string }, options?: { width?: number; height?: number; color?: boolean; lang?: Lang }): string[];
export const LANGS: Record<Lang, { name: string }>;
export const DEPARTMENTS: Department[];
