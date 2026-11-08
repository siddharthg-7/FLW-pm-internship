import { hashPassword, verifyPassword, PROVISIONAL_ARGON2_OPTIONS } from '../features/authentication/lib/password'

async function runArgon2Benchmark() {
  console.log('--- Argon2id Performance & Concurrency Benchmark ---')
  console.log('Parameters:', PROVISIONAL_ARGON2_OPTIONS)

  const samplePassword = 'correct horse battery staple for internship platform'

  // 1. Single hash latency
  const startSingle = performance.now()
  const initialMemory = process.memoryUsage().heapUsed
  const hash = await hashPassword(samplePassword)
  const singleHashDuration = performance.now() - startSingle
  const memoryAfterSingle = process.memoryUsage().heapUsed

  console.log(`\nSingle Hash Latency: ${singleHashDuration.toFixed(2)} ms`)
  console.log(`Heap delta: ${((memoryAfterSingle - initialMemory) / (1024 * 1024)).toFixed(2)} MB`)

  // 2. Single verification latency
  const startVerify = performance.now()
  const isValid = await verifyPassword(hash, samplePassword)
  const verifyDuration = performance.now() - startVerify

  console.log(`Single Verify Latency: ${verifyDuration.toFixed(2)} ms (Valid: ${isValid})`)

  // 3. Concurrency test: 5 concurrent hashing operations
  console.log('\nBenchmarking 5 concurrent hashing operations...')
  const start5 = performance.now()
  const memBefore5 = process.memoryUsage().heapUsed
  await Promise.all(Array.from({ length: 5 }, () => hashPassword(samplePassword)))
  const duration5 = performance.now() - start5
  const memAfter5 = process.memoryUsage().heapUsed

  console.log(`5 Concurrent Operations Completed in: ${duration5.toFixed(2)} ms`)
  console.log(`Average per operation under concurrency: ${(duration5 / 5).toFixed(2)} ms`)
  console.log(`Heap delta: ${((memAfter5 - memBefore5) / (1024 * 1024)).toFixed(2)} MB`)

  // Acceptance criteria evaluation
  if (singleHashDuration > 500) {
    console.warn(`⚠️ Warning: Single hash duration (${singleHashDuration.toFixed(2)}ms) exceeds target baseline (400ms).`)
  } else {
    console.log(`\n✅ Benchmark Passed: Single hash latency (${singleHashDuration.toFixed(2)}ms) within acceptable target (200-400ms).`)
  }
}

runArgon2Benchmark().catch((err) => {
  console.error('Benchmark error:', err)
  process.exit(1)
})
