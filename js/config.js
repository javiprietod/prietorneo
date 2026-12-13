// ── Configuración del torneo ────────────────────────────────────────────
// Pega aquí la config de tu proyecto Firebase (Consola → Configuración del proyecto → Tus apps → Web).
// Si apiKey está vacío, la web funciona en MODO LOCAL (solo este navegador), útil para probar.
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCuma92jb9SeWnR1iKGeamDqimE1ygbFnM',
  authDomain: 'prietorneo.firebaseapp.com',
  projectId: 'prietorneo',
  storageBucket: 'prietorneo.firebasestorage.app',
  messagingSenderId: '566019676455',
  appId: '1:566019676455:web:6e4e7fc076eb6dfe28b102',
};

// SHA-256 de la contraseña de admin. Por defecto "admin": cámbiala.
// Genera la tuya con:  printf 'tu-clave' | shasum -a 256
export const ADMIN_PASSWORD_SHA256 = '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918';

export const TOURNAMENT = {
  name: 'Prietorneo',
  date: '10 de enero de 2027',
  honoree: 'antonio-prieto', // id del homenajeado (barra fija arriba)
  dedication:
    'Para Antonio, que nos ha enseñado que cada semana se puede "saber lo que te pasa" con algo distinto y que ha creado una familia maravillosa que le ganará al golf.',
};

// Jugadores iniciales (el admin puede añadir, quitar y reordenar desde #admin).
// gender: 'M' = amarillas, 'F' = rojas.
export const DEFAULT_PLAYERS = [
  ['antonio-prieto', 'Antonio Prieto', 'M'],
  ['alejandro-martinez', 'Alejandro Martínez de Guinea', 'M'],
  ['jorge-gomez', 'Jorge Gómez', 'M'],
  ['carlos-garcia', 'Carlos García-Hirschfeld', 'M'],
  ['teresa-travesi', 'Teresa Travesí', 'F'],
  ['javi-prieto', 'Javier Prieto', 'M'],
  ['cristina-dominguez', 'Cristina Domínguez', 'F'],
  ['rocio-prieto', 'Rocío Prieto', 'F'],
  ['luisa-prieto', 'Luisa Prieto', 'F'],
  ['elena-bonaplata', 'Elena Bonaplata', 'F'],
  ['javier-serrano', 'Javier Serrano', 'M'],
].map(([id, name, gender]) => ({ id, name, gender, hcp: null }));

export const DEFAULT_GROUPS = [
  { id: 'g1', name: 'Partida 1', time: '10:00', order: ['antonio-prieto', 'alejandro-martinez', 'jorge-gomez', 'carlos-garcia'] },
  { id: 'g2', name: 'Partida 2', time: '10:10', order: ['teresa-travesi', 'javi-prieto', 'cristina-dominguez', 'rocio-prieto'] },
  { id: 'g3', name: 'Partida 3', time: '10:20', order: ['luisa-prieto', 'elena-bonaplata', 'javier-serrano'] },
];
