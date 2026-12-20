/**
 * Registro de novedades orientado a usuarios (sin tecnicismos).
 * Al publicar una nueva versión, actualiza APP_VERSION y añade una nueva entrada
 * al principio de CHANGELOG para que se muestre automáticamente el aviso al abrir la app.
 */

export interface ReleaseEntry {
  version: string;
  date: string;
  title: string;
  highlights: string[];
}

export const APP_VERSION = '2.2.0';
const LAST_SEEN_VERSION_KEY = 'librarytracker_last_seen_version';

export const CHANGELOG: ReleaseEntry[] = [
  {
    version: '2.2.0',
    date: 'Diciembre 2026',
    title: 'Lista de Deseos y sección de Libros renovada',
    highlights: [
      '🌟 Lista de Deseos (Wishlist): separa los juegos y libros que aún no tienes de tus pendientes, pudiendo anotar fecha estimada de salida y precio objetivo.',
      '📚 Mejoras en Libros: nueva vista Lista compacta, edición en lote y botón «🎲 ¿Qué leo hoy?» para elegir tu próxima lectura al azar.',
      '⚡ Progreso rápido de lectura: suma +10 o +25 páginas directamente desde la tarjeta del libro que estás leyendo.',
      '📄 Exportación de Libros a CSV: descarga toda tu biblioteca de libros lista para abrir en Excel o Google Sheets.',
      '🔽 Estadísticas plegables: ahora puedes ocultar o desplegar el panel de estadísticas en un toque para evitar hacer tanto scroll en el móvil.',
    ],
  },
  {
    version: '2.1.0',
    date: 'Diciembre 2026',
    title: 'Más control sobre tu colección de juegos y libros',
    highlights: [
      '💿 Formato Físico y Digital: ahora puedes indicar si tienes cada juego en físico, digital, ambos, o marcar los que quieres comprar en físico.',
      '🤝 Préstamos independientes: presta un juego físico a un amigo sin perder su estado real (Jugado, En curso, etc.).',
      '☑️ Edición en lote y vista Lista: selecciona varios juegos de golpe para cambiar su formato o alterna entre carátulas y lista compacta.',
      '🎲 Botón «¿A qué juego hoy?»: elige al azar un juego pendiente cuando no sepas qué empezar.',
      '📊 Estadísticas interactivas: pulsa en cualquier tarjeta o barra de los gráficos para filtrar el listado automáticamente.',
      '🎯 Objetivo anual de lectura y escáner de códigos de barras (📷) para añadir libros más rápido desde el móvil.',
      '☁️ Sincronización más fácil con Google Drive: aviso automático cuando hay una copia más reciente y estado visible en Ajustes.',
    ],
  },
  {
    version: '2.0.0',
    date: 'Diciembre 2026',
    title: 'Tu biblioteca siempre en tu dispositivo',
    highlights: [
      '📱 Acceso instantáneo sin necesidad de crear cuenta ni iniciar sesión.',
      '👥 Modo Cooperativo: insignias y filtro para encontrar rápido juegos cooperativos locales, online o de campaña.',
      '📊 Nuevos gráficos por año de lanzamiento y por mes de compleción.',
      '📲 Mejora en la instalación como aplicación en móvil y ordenador.',
    ],
  },
];

export function getLatestRelease(): ReleaseEntry {
  return CHANGELOG[0];
}

export function hasUnseenUpdate(): boolean {
  if (typeof localStorage === 'undefined') return false;
  return localStorage.getItem(LAST_SEEN_VERSION_KEY) !== APP_VERSION;
}

export function markUpdateAsSeen(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(LAST_SEEN_VERSION_KEY, APP_VERSION);
}
