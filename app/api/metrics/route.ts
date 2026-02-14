import { NextResponse } from 'next/server';
import { apiMetrics } from '@/lib/utils/api-metrics';
import { rateLimiter } from '@/lib/utils/rate-limiter';

/**
 * GET /api/metrics
 *
 * Returns API usage metrics and statistics
 * Useful for monitoring API health and optimization
 */
export async function GET() {
    try {
        const apiStats = apiMetrics.getStats();
        const rateLimiterStats = rateLimiter.getStats();

        return NextResponse.json({
            status: 'ok',
            timestamp: new Date().toISOString(),
            apiUsage: apiStats,
            rateLimiter: rateLimiterStats,
            recommendations: generateRecommendations(apiStats, rateLimiterStats),
        });
    } catch (error) {
        console.error('Error fetching metrics:', error);
        return NextResponse.json(
            { status: 'error', message: 'Failed to fetch metrics' },
            { status: 500 }
        );
    }
}

/**
 * Generate recommendations based on metrics
 */
function generateRecommendations(
    apiStats: any,
    rateLimiterStats: any
): string[] {
    const recommendations: string[] = [];

    // Check if queue is backing up
    if (rateLimiterStats.queueLength > 10) {
        recommendations.push(
            `Rate limiter queue is backing up (${rateLimiterStats.queueLength} pending). Consider increasing rate limits or optimizing API calls.`
        );
    }

    // Check cache hit rate
    const cacheHitRate = parseFloat(apiStats.cacheHitRate);
    if (cacheHitRate < 50) {
        recommendations.push(
            `Low cache hit rate (${apiStats.cacheHitRate}). Consider increasing cache TTL for frequently accessed data.`
        );
    }

    // Check error rate
    const errorRate = apiStats.errors / (apiStats.restCalls || 1) * 100;
    if (errorRate > 5) {
        recommendations.push(
            `High error rate (${errorRate.toFixed(1)}%). Check API connectivity and rate limits.`
        );
    }

    // Check API usage
    const requestsPerMinute = parseFloat(apiStats.requestsPerMinute);
    if (requestsPerMinute > 50) {
        recommendations.push(
            `High API usage (${requestsPerMinute} req/min). Consider implementing request batching or increasing polling intervals.`
        );
    }

    return recommendations.length > 0
        ? recommendations
        : ['All metrics look healthy! 👍'];
}
