const paths = {
  pick: 'm3 20 10-11 M6 5c5-4 12 0 15 6l-7-3-3-3-5 0Z',
  camp: 'm2 19 8-14 8 14H2Zm8-14 12 14h-4M7 19l3-6 3 6',
  map: 'm3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2V5Zm6-2v15m6-12v15',
  bag: 'M6 8h12l2 5v7H4v-7l2-5Zm2 0V6a4 4 0 0 1 8 0v2M4 13h16m-12 3h3',
  crosshair: 'M9 3a9 9 0 1 0 6 0M12 1v6m0 10v6M1 12h6m10 0h6 M10 12h4',
  coin: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 8l3 4-3 4-3-4 3-4Z',
  gem: 'm12 2 7 7-2 9-5 4-5-4-2-9 7-7Zm0 0L9 10l3 12 3-12-3-8ZM5 9l4 1h6l4-1',
  volume: 'M3 9h4l5-5v16l-5-5H3V9Zm12-2a7 7 0 0 1 0 10m3-13a11 11 0 0 1 0 16',
  mute: 'M3 9h4l5-5v16l-5-5H3V9Zm12 0 6 6m0-6-6 6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 5 2c-1.5 1-2 1.5-2 3m0 3v.1',
  brick: 'm2 9 10-5 10 5-10 5L2 9Zm0 0v7l10 5 10-5V9M12 14v7m4-16L6 11',
  bolt: 'm14 2-11 12h8l-1 8 11-13h-8l1-7Z',
  shield: 'm12 2 8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5l8-3Z',
  chevron: 'm9 5 7 7-7 7',
  down: 'm6 9 6 6 6-6',
  close: 'm6 6 12 12m0-12L6 18',
  settings: 'M3 6h10m4 0h4M3 12h3m4 0h11M3 18h12m4 0h2M13 3v6m-7 0v6m9 0v6',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  plus: 'M12 5v14m-7-7h14',
  minus: 'M5 12h14',
  hour: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18Zm0 4v5l4 2',
  pin: 'M19 9c0 5-7 12-7 12S5 14 5 9a7 7 0 1 1 14 0Zm-5 .3a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  shop: 'm3 9 2-6h14l2 6M4 10v10h16V10M2 9c0 4 5 4 5 0 0 4 5 4 5 0 0 4 5 4 5 0 0 4 5 4 5 0H2Zm6 11v-5h5v5',
  forge: 'm3 8 4-4 6 4-4 5-6-5Zm7 3 10 9m-8-8 2-2',
  train: 'm3 8 9-5 9 5-9 5-9-5Zm4 3v5l5 3 5-3v-5m4-2v7',
  portal: 'M3 21h18M5 20V9a7 7 0 0 1 14 0v11M9 20V9a3 3 0 0 1 6 0v11',
  flag: 'M5 21V3m0 1c5-4 9 4 15 0v9c-6 4-10-4-15 0',
  play: 'm7 4 13 8-13 8V4Z',
  pause: 'M7 4v16m10-16v16',
  drop: 'm12 2 7 8-7 12-7-12 7-8Z',
  check: 'm4 12 5 5L20 6',
  lock: 'M5 10h14v11H5V10Zm3 0V7a4 4 0 1 1 8 0v3',
  users: 'M15 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM5 20v-2a7 7 0 0 1 14 0v2M18 5a3 3 0 0 1 0 6m2 3 2 3',
  box: 'm3 7 9-5 9 5v10l-9 5-9-5V7Zm0 0 9 5 9-5m-9 5v10',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  compass: 'm15 6-2 7-7 4 3-8 6-3Zm7 6a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z',
  saved: 'M3 4h15l3 3v13H3V4Zm4 0v6h9V4M7 20v-7h10v7',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  clock: 'M12 3a9 9 0 1 1-.01 0M12 7v5l4 2',
  leaf: 'M4 19C0 8 12 4 21 3c0 10-6 18-15 15m0 0L16 9',
  focus: 'M7 3H3v4m14-4h4v4M3 17v4h4m14-4v4h-4m-8-9h6',
};
export const icon = (id, size = 18) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" width="' +
  size +
  '" height="' +
  size +
  '" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  (paths[id] || paths.gem) +
  '"/></svg>';
