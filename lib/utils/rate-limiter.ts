/**
 * Rate Limiter Utility
 *
 * Manages API request queuing to respect Fubon Neo API rate limits.
 * Prevents 429 "Too Many Requests" errors by controlling request frequency.
 */

interface QueueItem {
  fn: () => Promise<any>;
  resolve: (value: any) => void;
  reject: (error: any) => void;
}

class RateLimiter {
  private queue: QueueItem[] = [];
  private requestsPerMinute: number;
  private requestsPerSecond: number;
  private lastReset = Date.now();
  private requestCount = 0;
  private processing = false;

  constructor(
    requestsPerMinute: number = 60,
    requestsPerSecond: number = 1
  ) {
    this.requestsPerMinute = requestsPerMinute;
    this.requestsPerSecond = requestsPerSecond;
  }

  /**
   * Execute a function with rate limiting
   * @param fn The async function to execute
   * @returns Promise that resolves with the function result
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push({ fn, resolve, reject });
      if (!this.processing) {
        this.processQueue();
      }
    });
  }

  private async processQueue() {
    this.processing = true;

    while (this.queue.length > 0) {
      // Reset counter every minute
      if (Date.now() - this.lastReset > 60000) {
        this.requestCount = 0;
        this.lastReset = Date.now();
      }

      // If limit exceeded, wait
      if (this.requestCount >= this.requestsPerMinute) {
        const waitTime = 60000 - (Date.now() - this.lastReset);
        console.log(`⏳ Rate limit reached. Waiting ${waitTime}ms...`);
        console.log(`📋 Queue length: ${this.queue.length} pending requests`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        this.requestCount = 0;
        this.lastReset = Date.now();
      }

      const item = this.queue.shift();
      if (!item) break;

      try {
        const result = await item.fn();
        item.resolve(result);
        this.requestCount++;

        // Log stats periodically (every 10 requests)
        if (this.requestCount % 10 === 0) {
          console.log(
            `📊 Rate Limiter Stats: ${this.requestCount}/${this.requestsPerMinute} requests used this minute`
          );
        }

        // Throttle: Wait between requests to respect per-second limit
        const delayMs = 1000 / this.requestsPerSecond;
        if (this.queue.length > 0) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
      } catch (error) {
        item.reject(error);
      }
    }

    this.processing = false;
  }

  /**
   * Get current queue statistics
   */
  getStats() {
    return {
      queueLength: this.queue.length,
      requestsThisMinute: this.requestCount,
      requestsPerMinute: this.requestsPerMinute,
      isProcessing: this.processing,
    };
  }
}

// Global singleton instance
// Rate limits are configured via environment variables
const requestsPerMinute = parseInt(
  process.env.FUBON_NEO_RATE_LIMIT_PER_MIN || '60',
  10
);
const requestsPerSecond = parseInt(
  process.env.FUBON_NEO_RATE_LIMIT_PER_SEC || '1',
  10
);

export const rateLimiter = new RateLimiter(
  requestsPerMinute,
  requestsPerSecond
);

// Export class for testing purposes
export { RateLimiter };
