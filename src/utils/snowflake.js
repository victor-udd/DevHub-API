const EPOCH = 1767225600000n;
const WORKER_BITS = 10n;
const SEQUENCE_BITS = 12n;
const WORKER_ID = BigInt(process.env.WORKER_ID || 1) & 1023n;
const MAX_SEQUENCE = (1n << SEQUENCE_BITS) - 1n;

let lastTimestamp = -1n;
let sequence = 0n;

export function generateId() {
  let now = BigInt(Date.now());
  if (now < lastTimestamp) now = lastTimestamp;

  if (now === lastTimestamp) {
    sequence = (sequence + 1n) & MAX_SEQUENCE;
    if (sequence === 0n) {
      while (now <= lastTimestamp) now = BigInt(Date.now());
    }
  } else {
    sequence = 0n;
  }

  lastTimestamp = now;
  return (
    ((now - EPOCH) << (WORKER_BITS + SEQUENCE_BITS)) |
    (WORKER_ID << SEQUENCE_BITS) |
    sequence
  );
}
