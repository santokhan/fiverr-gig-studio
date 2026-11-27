/**
 * Runs async jobs one at a time, in the order they were added.
 * A job that fails doesn't stop the jobs queued after it.
 *
 *   const enqueue = createSerialQueue();
 *   const result = await enqueue(() => doWork());
 */
export function createSerialQueue() {
  let tail = Promise.resolve();

  return function enqueue(job) {
    const result = tail.then(() => job());
    tail = result.catch(() => {});   // keep the chain going after a failure
    return result;
  };
}
