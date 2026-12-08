function parseMediaSlot(id) {
  const parts = String(id).split('-');
  if (parts[0] === 'station' && parts[2] === 'photo') return { kind: 'station', station: Number(parts[1]), slot: Number(parts[3]) };
  if (parts[0] === 'tower') return { kind: 'tower', site: Number(parts[1]), slot: Number(parts[2]) };
  if (parts[0] === 'ookla') return { kind: 'ookla', station: Number(parts[1]), rat: parts[2], slot: Number(parts[3]) };
  return null;
}

if (typeof module !== 'undefined') module.exports = { parseMediaSlot };
