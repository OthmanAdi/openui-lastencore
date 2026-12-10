export const songs = [
  { title: 'Afterimage', start: 1368, end: 1374 },
  { title: 'Violet Hour', start: 1374, end: 1379 },
  { title: 'Soft Static', start: 1379, end: 1384 },
];
export const services = {
  encore: { name: 'N8 • Last bus', departure: 1398 },
  train: { name: 'R2 • Last train', departure: 1391 },
};
const dayMinutes = 24 * 60;
export const maxWalk = dayMinutes - 1;

export function clock(minutes) {
  const local = ((minutes % dayMinutes) + dayMinutes) % dayMinutes;
  return String(Math.floor(local / 60)).padStart(2, '0') + ':' + String(local % 60).padStart(2, '0');
}

function allowances({ coat = false, stepFree = false, buffer = false }) {
  return { queue: coat ? 6 : 0, exit: stepFree ? 4 : 0, margin: buffer ? 3 : 0 };
}

export function makeCustomPlan(departureTime, walkInput, prefs = {}) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(departureTime) || !/^\d+$/.test(walkInput)) return null;
  const walk = Number(walkInput);
  if (walk > maxWalk) return null;
  const [hours, minutes] = departureTime.split(':').map(Number);
  const departure = hours * 60 + minutes;
  const { queue, exit, margin } = allowances(prefs);
  const total = walk + queue + exit + margin;
  const leave = departure - total;
  return { departure, walk, queue, exit, margin, total, leave, daysBefore: Math.max(0, Math.ceil(-leave / dayMinutes)) };
}
export function makePlan({mode='encore',coat=false,stepFree=false,buffer=false}={}) {
  const service = services[mode];
  const walk = 14;
  const { queue, exit, margin } = allowances({ coat, stepFree, buffer });
  const total = walk + queue + exit + margin;
  const leave = service.departure - total;
  const complete = songs.filter(song => song.end <= leave).length;
  return {mode,coat,stepFree,buffer,service,walk,queue,exit,margin,total,leave,complete,fallbackLeave:1428-total};
}