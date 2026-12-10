export const songs = [
  { title: 'Afterimage', start: 1368, end: 1374 },
  { title: 'Violet Hour', start: 1374, end: 1379 },
  { title: 'Soft Static', start: 1379, end: 1384 },
];
export const services = {
  encore: { name: 'N8 • Last bus', departure: 1398 },
  train: { name: 'R2 • Last train', departure: 1391 },
};
export const clock = m => String(Math.floor(m / 60) % 24).padStart(2,'0') + ':' + String(m % 60).padStart(2,'0');
export function makePlan({mode='encore',coat=false,stepFree=false,buffer=false}={}) {
  const service = services[mode];
  const walk = 14, queue = coat ? 6 : 0, exit = stepFree ? 4 : 0, margin = buffer ? 3 : 0;
  const total = walk + queue + exit + margin;
  const leave = service.departure - total;
  const complete = songs.filter(song => song.end <= leave).length;
  return {mode,coat,stepFree,buffer,service,walk,queue,exit,margin,total,leave,complete,fallbackLeave:1428-total};
}