export type Player = {
  number: number;
  name: string;
  position: string;
  birth: string; // ISO
  heightM?: number;
  signed: string; // ISO, fecha de incorporacion
};

/** Fuente: Transfermarkt, plantilla 26/27 (consultada el 1-12-2026). Lista incompleta. */
export const SQUAD: Player[] = [
  { number: 2, name: "Santiago Chicao", position: "Defensa central", birth: "2002-11-23", heightM: 1.8, signed: "2026-02-19" },
  { number: 3, name: "Rodrigo Arriagada", position: "Lateral izquierdo", birth: "2003-02-11", heightM: 1.78, signed: "2026-02-21" },
  { number: 26, name: "Alonso López", position: "Lateral izquierdo", birth: "2005-04-15", heightM: 1.85, signed: "2026-05-04" },
  { number: 17, name: "Jeremy Olivares", position: "Mediocentro", birth: "2002-07-20", heightM: 1.7, signed: "2026-02-13" },
  { number: 10, name: "Felipe Brito", position: "Mediocentro ofensivo", birth: "1996-08-25", heightM: 1.81, signed: "2026-03-12" },
  { number: 15, name: "Claudio Espinoza", position: "Mediocentro ofensivo", birth: "2002-06-24", heightM: 1.72, signed: "2026-04-06" },
  { number: 34, name: "Diego Fernández Picarte", position: "Mediocentro ofensivo", birth: "2003-11-03", heightM: 1.75, signed: "2026-04-01" },
  { number: 7, name: "Darwin Manríquez", position: "Extremo izquierdo", birth: "2004-06-21", heightM: 1.75, signed: "2026-02-21" },
  { number: 21, name: "Alexis Mancilla", position: "Delantero centro", birth: "2004-04-20", heightM: 1.84, signed: "2026-04-05" },
  { number: 9, name: "Ramiro Pavez", position: "Delantero centro", birth: "2004-03-21", signed: "2026-03-12" },
];
