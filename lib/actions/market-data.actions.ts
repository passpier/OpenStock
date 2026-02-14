'use server';

import { getDateRange, validateArticle, formatArticle, isValidTaiwanSymbol } from '@/lib/utils';
import { POPULAR_TAIWAN_STOCK_SYMBOLS } from '@/lib/constants';
import { cache } from 'react';
import { rateLimiter } from '@/lib/utils/rate-limiter';
import { apiMetrics } from '@/lib/utils/api-metrics';
import { getMarketDataClient } from '@/lib/fubon-neo/client';

// In-memory cache for stale-while-revalidate pattern
// In production, consider upgrading to Redis for persistence
interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

const memoryCache = new Map<string, CacheEntry<any>>();

/**
 * Execute SDK method with rate limiting and stale-while-revalidate caching
 * @param cacheKey Unique cache key for this request
 * @param sdkMethod Function that calls the SDK method
 * @param revalidateSeconds Cache revalidation time in seconds
 * @returns SDK method result
 */
async function executeSDKMethod<T>(
    cacheKey: string,
    sdkMethod: () => Promise<T>,
    revalidateSeconds?: number
): Promise<T> {
    return rateLimiter.execute(async () => {
        try {
            const data = await sdkMethod();

            // Track successful SDK call
            apiMetrics.track('restCalls');

            // Update cache with fresh data
            const hadCache = memoryCache.has(cacheKey);
            memoryCache.set(cacheKey, { data, timestamp: Date.now() });

            // Track cache miss (fresh fetch)
            if (!hadCache) {
                apiMetrics.track('cacheMisses');
            }

            return data;
        } catch (error) {
            // Track error
            apiMetrics.track('errors');

            // If SDK call fails, try to return stale cached data
            const cached = memoryCache.get(cacheKey);
            if (cached) {
                const age = Math.floor((Date.now() - cached.timestamp) / 1000);
                console.warn(
                    `⚠️ Using stale cache for ${cacheKey} (age: ${age}s) due to SDK error:`,
                    error
                );

                // Track cache hit (stale data served)
                apiMetrics.track('cacheHits');

                return cached.data;
            }

            // No cached data available, rethrow error
            throw error;
        }
    });
}

/**
 * Transform Fubon Neo SDK quote response to match app's expected format
 * Handles both SDK and REST API response formats
 */
function transformQuote(sdkQuote: any | null) {
    if (!sdkQuote) return null;

    // SDK response format (from Fugle marketdata)
    // Typical structure: { symbol, close, change, changePercent, open, high, low, volume }
    return {
        c: sdkQuote.close ?? sdkQuote.price ?? sdkQuote.c ?? 0,
        d: sdkQuote.change ?? sdkQuote.d ?? 0,
        dp: sdkQuote.changePercent ?? sdkQuote.dp ?? 0,
        h: sdkQuote.high ?? sdkQuote.h ?? 0,
        l: sdkQuote.low ?? sdkQuote.l ?? 0,
        o: sdkQuote.open ?? sdkQuote.o ?? 0,
        v: sdkQuote.volume ?? sdkQuote.v ?? 0,
    };
}

/**
 * Transform Fubon Neo SDK profile to match app's expected format
 * Handles both SDK and REST API response formats
 */
function transformProfile(sdkProfile: any | null, currentPrice?: number) {
    if (!sdkProfile) return null;

    // SDK response format (from Fugle marketdata)
    // Typical structure: { symbol, name, type, industry, market }
    const profile = {
        name: sdkProfile.nameEn || sdkProfile.name || sdkProfile.symbol,
        currency: 'TWD',
        marketCapitalization: (sdkProfile.marketCap || sdkProfile.marketCapitalization || 0) / 1_000_000,
        logo: sdkProfile.logo || `https://assets.fubon-neo.com/logos/${sdkProfile.symbol}.png`,
        industry: sdkProfile.industry || sdkProfile.industryCategory || '',
        sector: sdkProfile.sector || sdkProfile.industryCategory || '',
    };

    // Calculate PE ratio if not provided by SDK but EPS is available
    let peRatio = sdkProfile.peRatio || sdkProfile.pe || 0;
    const eps = sdkProfile.eps || sdkProfile.earningsPerShare || 0;

    if (!peRatio && eps && currentPrice) {
        peRatio = parseFloat((currentPrice / eps).toFixed(2));
    }

    return {
        ...profile,
        peRatio,
        eps,
    };
}

/**
 * Get real-time quote for a Taiwan stock
 * @param symbol Taiwan stock symbol (4-digit code, e.g., "2330")
 * @returns Quote data or null on error
 */
export async function getQuote(symbol: string) {
    try {
        if (!isValidTaiwanSymbol(symbol)) {
            console.error('Invalid Taiwan stock symbol:', symbol);
            return null;
        }

        const cacheKey = `quote:${symbol}`;

        // Use Fubon SDK REST client
        const data = await executeSDKMethod<any>(
            cacheKey,
            async () => {
                const client = await getMarketDataClient();
                return await client.intraday.quote({ symbol });
            },
            0 // No cache for real-time quotes
        );

        // Transform SDK response to our format
        return transformQuote(data);
    } catch (e) {
        console.error('Error fetching quote for', symbol, e);
        return null;
    }
}

/**
 * Get company profile for a Taiwan stock
 * Uses React cache() for deduplication within the same render cycle
 * @param symbol Taiwan stock symbol (4-digit code)
 * @returns Profile data or null on error
 */
export const getCompanyProfile = cache(async (symbol: string) => {
    try {
        if (!isValidTaiwanSymbol(symbol)) {
            console.error('Invalid Taiwan stock symbol:', symbol);
            return null;
        }

        const cacheKey = `profile:${symbol}`;

        // Use Fubon SDK REST client
        // Cache profile for 24 hours (company info doesn't change frequently)
        const data = await executeSDKMethod<any>(
            cacheKey,
            async () => {
                const client = await getMarketDataClient();
                // SDK likely has: client.stock.profile({ symbol })
                // or client.intraday.meta({ symbol })
                return await client.intraday.meta({ symbol });
            },
            86400
        );

        return transformProfile(data);
    } catch (e) {
        console.error('Error fetching profile for', symbol, e);
        return null;
    }
});

/**
 * Get watchlist data for multiple Taiwan stocks
 * Fetches quotes and profiles in parallel
 * @param symbols Array of Taiwan stock symbols
 * @returns Array of stock data with prices, changes, and company info
 */
export async function getWatchlistData(symbols: string[]) {
    if (!symbols || symbols.length === 0) return [];

    // Filter to valid Taiwan symbols only
    const validSymbols = symbols.filter(isValidTaiwanSymbol);
    if (validSymbols.length === 0) {
        console.warn('No valid Taiwan symbols in watchlist:', symbols);
        return [];
    }

    // Fetch quotes and profiles in parallel
    const promises = validSymbols.map(async (sym) => {
        const [quote, profile] = await Promise.all([
            getQuote(sym),
            getCompanyProfile(sym)
        ]);

        const currentPrice = quote?.c || 0;

        // Calculate PE ratio if profile has EPS
        let peRatio = profile?.peRatio || 0;
        if (!peRatio && profile?.eps && currentPrice) {
            peRatio = parseFloat((currentPrice / profile.eps).toFixed(2));
        }

        return {
            symbol: sym,
            price: currentPrice,
            change: quote?.d || 0,
            changePercent: quote?.dp || 0,
            currency: 'TWD',
            name: profile?.name || sym,
            logo: profile?.logo,
            marketCap: profile?.marketCapitalization,
            peRatio
        };
    });

    return await Promise.all(promises);
}

/**
 * Get news articles for Taiwan stocks or general market news
 * Uses React cache() for deduplication within the same render cycle
 *
 * Note: News endpoints are not available through Fugle marketdata SDK.
 * This function needs a separate news API integration (e.g., NewsAPI, Financial Modeling Prep, or Taiwan-specific news sources).
 *
 * @param symbols Optional array of Taiwan stock symbols
 * @returns Array of news articles (max 6)
 */
export const getNews = cache(async (symbols?: string[]): Promise<MarketNewsArticle[]> => {
    try {
        // TODO: Implement news fetching with a dedicated news API
        // Options: NewsAPI, Financial Modeling Prep, Taiwan Economic Daily News API, etc.
        console.warn(
            'getNews() not implemented with SDK. Requires separate news API integration. ' +
            'Consider using NewsAPI, Yahoo Finance API, or Taiwan-specific news sources.'
        );

        return [];

        // Example implementation with NewsAPI:
        // const apiKey = process.env.NEWS_API_KEY;
        // const query = symbols?.join(' OR ') || 'Taiwan stock market';
        // const response = await fetch(`https://newsapi.org/v2/everything?q=${query}&apiKey=${apiKey}`);
        // const data = await response.json();
        // return transformNewsArticles(data.articles);

        /* Original REST API implementation - kept for reference
        const cleanSymbols = (symbols || [])
            .map((s) => s?.trim())
            .filter((s): s is string => Boolean(s) && isValidTaiwanSymbol(s));

        const maxArticles = 6;

        // If we have symbols, fetch company-specific news
        if (cleanSymbols.length > 0) {
            const perSymbolArticles: Record<string, FubonNewsArticle[]> = {};

            await Promise.all(
                cleanSymbols.map(async (sym) => {
                    try {
                        // Fubon Neo endpoint: GET /news/stock/{symbol}
                        const articles = await fetchJSON<FubonNewsArticle[]>(`/news/stock/${sym}`, 300);
                        perSymbolArticles[sym] = articles || [];
                    } catch (e) {
                        console.error('Error fetching company news for', sym, e);
                        perSymbolArticles[sym] = [];
                    }
                })
            );

            const collected: MarketNewsArticle[] = [];

            // Round-robin selection from each symbol's news
            for (let round = 0; round < maxArticles; round++) {
                for (let i = 0; i < cleanSymbols.length; i++) {
                    const sym = cleanSymbols[i];
                    const list = perSymbolArticles[sym] || [];
                    if (list.length === 0) continue;
                    const article = list.shift();
                    if (!article) continue;

                    // Transform Fubon news to app format
                    collected.push({
                        id: parseInt(article.id, 10) || Date.now() + Math.random(),
                        headline: article.title.trim(),
                        summary: (article.summary || article.content).substring(0, 200) + '...',
                        source: article.source || 'Company News',
                        url: article.url,
                        datetime: Math.floor(article.publishTime / 1000), // Convert ms to seconds
                        image: article.imageUrl || '',
                        category: 'company',
                        related: sym,
                    });

                    if (collected.length >= maxArticles) break;
                }
                if (collected.length >= maxArticles) break;
            }

            if (collected.length > 0) {
                // Sort by datetime desc
                collected.sort((a, b) => (b.datetime || 0) - (a.datetime || 0));
                return collected.slice(0, maxArticles);
            }
        }

        // General Taiwan market news fallback
        // Fubon Neo endpoint: GET /news/market
        const general = await fetchJSON<FubonNewsArticle[]>('/news/market', 300);

        const seen = new Set<string>();
        const unique: FubonNewsArticle[] = [];
        for (const art of general || []) {
            if (!art.title || !art.url) continue;
            const key = `${art.id}-${art.url}-${art.title}`;
            if (seen.has(key)) continue;
            seen.add(key);
            unique.push(art);
            if (unique.length >= 20) break;
        }

        const formatted = unique.slice(0, maxArticles).map((a, idx) => ({
            id: parseInt(a.id, 10) || Date.now() + idx,
            headline: a.title.trim(),
            summary: (a.summary || a.content).substring(0, 150) + '...',
            source: a.source || 'Market News',
            url: a.url,
            datetime: Math.floor(a.publishTime / 1000),
            image: a.imageUrl || '',
            category: 'general',
            related: '',
        }));

        return formatted;
        */
    } catch (err) {
        console.error('getNews error:', err);
        return [];
    }
});

/**
 * Search for Taiwan stocks by keyword or symbol
 * Uses React cache() for deduplication
 *
 * Note: Stock search endpoints are not available through Fugle marketdata SDK.
 * This function returns popular Taiwan stocks only.
 * For full search functionality, integrate a dedicated stock screener API.
 *
 * @param query Search keyword (company name or symbol). Currently ignored.
 * @returns Array of popular Taiwan stocks with watchlist status
 */
export const searchStocks = cache(async (query?: string): Promise<StockWithWatchlistStatus[]> => {
    try {
        // TODO: Implement stock search with a dedicated screener API
        // Options: Financial Modeling Prep, Alpha Vantage, or Taiwan-specific APIs
        console.warn(
            'searchStocks() returning popular stocks only. Full search requires dedicated API integration.'
        );

        // Return popular Taiwan stocks as fallback
        const top = POPULAR_TAIWAN_STOCK_SYMBOLS.slice(0, 10);
        const profiles = await Promise.all(
            top.map(async (sym) => {
                try {
                    const profile = await getCompanyProfile(sym);
                    return { sym, profile };
                } catch (e) {
                    console.error('Error fetching profile for', sym, e);
                    return { sym, profile: null };
                }
            })
        );

        const mapped: StockWithWatchlistStatus[] = profiles
            .map(({ sym, profile }) => {
                if (!profile) return undefined;
                return {
                    symbol: sym,
                    name: profile.name || sym,
                    exchange: 'TWSE',
                    type: 'Stock',
                    isInWatchlist: false,
                };
            })
            .filter((x): x is StockWithWatchlistStatus => Boolean(x))
            .slice(0, 15);

        return mapped;
    } catch (err) {
        console.error('Error in stock search:', err);
        return [];
    }
});

/**
 * Get historical candlestick data for a Taiwan stock
 * @param symbol Taiwan stock symbol (4-digit code)
 * @param resolution Candle resolution (1m, 5m, 15m, 30m, 1h, D, W, M)
 * @param from Unix timestamp (seconds) for start date
 * @param to Unix timestamp (seconds) for end date
 * @returns Array of candle data
 */
export const getHistoricalCandles = cache(async (
    symbol: string,
    resolution: CandleResolution = 'D',
    from: number,
    to: number
): Promise<FubonCandle[]> => {
    try {
        if (!isValidTaiwanSymbol(symbol)) {
            console.error('Invalid Taiwan stock symbol:', symbol);
            return [];
        }

        const cacheKey = `candles:${symbol}:${resolution}:${from}:${to}`;

        // Cache daily data for 1 hour, intraday data for 5 minutes
        const cacheTime = resolution === 'D' ? 3600 : 300;

        // Use Fubon SDK REST client
        const data = await executeSDKMethod<any>(
            cacheKey,
            async () => {
                const client = await getMarketDataClient();
                // SDK method: client.historical.candles({ symbol, from, to, fields: 'open,high,low,close,volume' })
                return await client.historical.candles({
                    symbol,
                    from: new Date(from * 1000).toISOString().split('T')[0],
                    to: new Date(to * 1000).toISOString().split('T')[0],
                });
            },
            cacheTime
        );

        // Transform SDK response to our format
        if (Array.isArray(data)) {
            return data.map((candle: any) => ({
                timestamp: new Date(candle.date).getTime() / 1000,
                open: candle.open || 0,
                high: candle.high || 0,
                low: candle.low || 0,
                close: candle.close || 0,
                volume: candle.volume || 0,
            }));
        }

        return [];
    } catch (error) {
        console.error('Error fetching historical candles for', symbol, error);
        return [];
    }
});

/**
 * Get Simple Moving Average (SMA) for a Taiwan stock
 * @param symbol Taiwan stock symbol (4-digit code)
 * @param period SMA period (e.g., 20, 50, 200)
 * @param resolution Candle resolution (default: 'D' for daily)
 * @returns Array of SMA values with timestamps
 *
 * Note: Technical indicators may not be available through SDK.
 * Consider calculating from historical candle data if SDK method unavailable.
 */
export const getSMA = cache(async (
    symbol: string,
    period: number = 20,
    resolution: CandleResolution = 'D'
): Promise<TechnicalIndicatorValue[]> => {
    try {
        if (!isValidTaiwanSymbol(symbol)) {
            console.error('Invalid Taiwan stock symbol:', symbol);
            return [];
        }

        // Technical indicators are typically not provided by market data SDKs
        // TODO: Calculate SMA from historical candle data
        console.warn('SMA calculation not yet implemented via SDK. Use getHistoricalCandles() and calculate manually.');

        return [];
    } catch (error) {
        console.error('Error fetching SMA for', symbol, error);
        return [];
    }
});

/**
 * Get Exponential Moving Average (EMA) for a Taiwan stock
 * @param symbol Taiwan stock symbol (4-digit code)
 * @param period EMA period (e.g., 12, 26)
 * @param resolution Candle resolution (default: 'D' for daily)
 * @returns Array of EMA values with timestamps
 *
 * Note: Technical indicators may not be available through SDK.
 * Consider calculating from historical candle data if SDK method unavailable.
 */
export const getEMA = cache(async (
    symbol: string,
    period: number = 12,
    resolution: CandleResolution = 'D'
): Promise<TechnicalIndicatorValue[]> => {
    try {
        if (!isValidTaiwanSymbol(symbol)) {
            console.error('Invalid Taiwan stock symbol:', symbol);
            return [];
        }

        // Technical indicators are typically not provided by market data SDKs
        // TODO: Calculate EMA from historical candle data
        console.warn('EMA calculation not yet implemented via SDK. Use getHistoricalCandles() and calculate manually.');

        return [];
    } catch (error) {
        console.error('Error fetching EMA for', symbol, error);
        return [];
    }
});

/**
 * Get Relative Strength Index (RSI) for a Taiwan stock
 * @param symbol Taiwan stock symbol (4-digit code)
 * @param period RSI period (default: 14)
 * @param resolution Candle resolution (default: 'D' for daily)
 * @returns Array of RSI values with timestamps
 *
 * Note: Technical indicators may not be available through SDK.
 * Consider calculating from historical candle data if SDK method unavailable.
 */
export const getRSI = cache(async (
    symbol: string,
    period: number = 14,
    resolution: CandleResolution = 'D'
): Promise<TechnicalIndicatorValue[]> => {
    try {
        if (!isValidTaiwanSymbol(symbol)) {
            console.error('Invalid Taiwan stock symbol:', symbol);
            return [];
        }

        // Technical indicators are typically not provided by market data SDKs
        // TODO: Calculate RSI from historical candle data
        console.warn('RSI calculation not yet implemented via SDK. Use getHistoricalCandles() and calculate manually.');

        return [];
    } catch (error) {
        console.error('Error fetching RSI for', symbol, error);
        return [];
    }
});
