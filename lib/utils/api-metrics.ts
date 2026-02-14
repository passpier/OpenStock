/**
 * API Metrics Utility
 *
 * Tracks API usage metrics for monitoring and optimization:
 * - REST API calls
 * - Cache hits/misses
 * - Errors
 * - Request patterns
 *
 * Usage:
 * import { apiMetrics } from '@/lib/utils/api-metrics';
 * apiMetrics.track('restCalls');
 * apiMetrics.getStats();
 */

class APIMetrics {
    private metrics = {
        restCalls: 0,
        cacheHits: 0,
        cacheMisses: 0,
        errors: 0,
    };

    private startTime = Date.now();
    private snapshots: APIMetricsSnapshot[] = [];

    /**
     * Track a metric event
     * @param type Type of metric to track
     */
    track(type: keyof typeof this.metrics) {
        this.metrics[type]++;

        // Take snapshot every 100 events for trend analysis
        const total = Object.values(this.metrics).reduce((sum, val) => sum + val, 0);
        if (total > 0 && total % 100 === 0) {
            this.takeSnapshot();
        }
    }

    /**
     * Get current metrics statistics
     */
    getStats() {
        const uptime = Date.now() - this.startTime;
        const totalRequests = this.metrics.restCalls;
        const cacheTotal = this.metrics.cacheHits + this.metrics.cacheMisses;
        const cacheHitRate = cacheTotal > 0
            ? ((this.metrics.cacheHits / cacheTotal) * 100).toFixed(1)
            : '0.0';

        return {
            ...this.metrics,
            cacheHitRate: `${cacheHitRate}%`,
            uptimeMs: uptime,
            uptimeFormatted: this.formatUptime(uptime),
            requestsPerMinute: totalRequests > 0
                ? ((totalRequests / uptime) * 60000).toFixed(2)
                : '0',
        };
    }

    /**
     * Take a snapshot of current metrics for trend analysis
     */
    private takeSnapshot() {
        this.snapshots.push({
            ...this.metrics,
            timestamp: Date.now(),
        });

        // Keep only last 100 snapshots (about 10,000 events)
        if (this.snapshots.length > 100) {
            this.snapshots.shift();
        }
    }

    /**
     * Get metrics snapshots for trend analysis
     */
    getSnapshots() {
        return this.snapshots;
    }

    /**
     * Reset all metrics (useful for testing)
     */
    reset() {
        this.metrics = {
            restCalls: 0,
            cacheHits: 0,
            cacheMisses: 0,
            errors: 0,
        };
        this.startTime = Date.now();
        this.snapshots = [];
    }

    /**
     * Format uptime in human-readable format
     */
    private formatUptime(ms: number): string {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);

        if (days > 0) return `${days}d ${hours % 24}h`;
        if (hours > 0) return `${hours}h ${minutes % 60}m`;
        if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
        return `${seconds}s`;
    }

    /**
     * Log metrics to console (useful for debugging)
     */
    logStats() {
        const stats = this.getStats();
        console.log('📊 API Metrics:', stats);
    }
}

// Global singleton instance
export const apiMetrics = new APIMetrics();

// Export class for testing
export { APIMetrics };
