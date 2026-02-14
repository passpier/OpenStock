export const NAV_ITEMS = [
    { href: '/', label: 'Dashboard' },
    { href: '/search', label: 'Search' },
    { href: '/watchlist', label: 'Watchlist' },
    { href: '/api-docs', label: 'API Docs' },
];

// Sign-up form select options
export const INVESTMENT_GOALS = [
    { value: 'Growth', label: 'Growth' },
    { value: 'Income', label: 'Income' },
    { value: 'Balanced', label: 'Balanced' },
    { value: 'Conservative', label: 'Conservative' },
];

export const RISK_TOLERANCE_OPTIONS = [
    { value: 'Low', label: 'Low' },
    { value: 'Medium', label: 'Medium' },
    { value: 'High', label: 'High' },
];

export const PREFERRED_INDUSTRIES = [
    { value: 'Technology', label: 'Technology' },
    { value: 'Healthcare', label: 'Healthcare' },
    { value: 'Finance', label: 'Finance' },
    { value: 'Energy', label: 'Energy' },
    { value: 'Consumer Goods', label: 'Consumer Goods' },
];

export const ALERT_TYPE_OPTIONS = [
    { value: 'upper', label: 'Upper' },
    { value: 'lower', label: 'Lower' },
];

export const CONDITION_OPTIONS = [
    { value: 'greater', label: 'Greater than (>)' },
    { value: 'less', label: 'Less than (<)' },
];

// TradingView Charts
export const MARKET_OVERVIEW_WIDGET_CONFIG = {
    colorTheme: 'dark', // dark mode
    dateRange: '12M', // last 12 months
    locale: 'en', // language
    largeChartUrl: '', // link to a large chart if needed
    isTransparent: true, // makes background transparent
    showFloatingTooltip: true, // show tooltip on hover
    plotLineColorGrowing: '#0FEDBE', // line color when price goes up
    plotLineColorFalling: '#0FEDBE', // line color when price falls
    gridLineColor: 'rgba(240, 243, 250, 0)', // grid line color
    scaleFontColor: '#DBDBDB', // font color for scale
    belowLineFillColorGrowing: 'rgba(41, 98, 255, 0.12)', // fill under line when growing
    belowLineFillColorFalling: 'rgba(41, 98, 255, 0.12)', // fill under line when falling
    belowLineFillColorGrowingBottom: 'rgba(41, 98, 255, 0)',
    belowLineFillColorFallingBottom: 'rgba(41, 98, 255, 0)',
    symbolActiveColor: 'rgba(15, 237, 190, 0.05)', // highlight color for active symbol
    tabs: [
        {
            title: 'Technology',
            symbols: [
                { s: 'TWSE:2330', d: 'TSMC' },
                { s: 'TWSE:2454', d: 'MediaTek' },
                { s: 'TWSE:2357', d: 'Asustek' },
                { s: 'TWSE:2382', d: 'Quanta' },
                { s: 'TWSE:3008', d: 'Largan' },
                { s: 'TWSE:2303', d: 'UMC' },
            ],
        },
        {
            title: 'Financial',
            symbols: [
                { s: 'TWSE:2881', d: 'Fubon Financial' },
                { s: 'TWSE:2882', d: 'Cathay Financial' },
                { s: 'TWSE:2886', d: 'Mega Financial' },
                { s: 'TWSE:2891', d: 'CTBC Financial' },
                { s: 'TWSE:2880', d: 'Hua Nan Financial' },
                { s: 'TWSE:2884', d: 'E.Sun Financial' },
            ],
        },
        {
            title: 'Manufacturing',
            symbols: [
                { s: 'TWSE:2317', d: 'Hon Hai' },
                { s: 'TWSE:2308', d: 'Delta Electronics' },
                { s: 'TWSE:2327', d: 'Yageo' },
                { s: 'TWSE:2301', d: 'Lite-On' },
                { s: 'TWSE:2324', d: 'Compal' },
            ],
        },
    ],
    support_host: 'https://www.tradingview.com', // TradingView host
    backgroundColor: '#141414', // background color
    width: '100%', // full width
    height: 600, // height in px
    showSymbolLogo: true, // show logo next to symbols
    showChart: true, // display mini chart
};

export const HEATMAP_WIDGET_CONFIG = {
    dataSource: 'TWSE',
    blockSize: 'market_cap_basic',
    blockColor: 'change',
    grouping: 'sector',
    isTransparent: true,
    locale: 'en',
    symbolUrl: '',
    colorTheme: 'dark',
    exchanges: [],
    hasTopBar: false,
    isDataSetEnabled: false,
    isZoomEnabled: true,
    hasSymbolTooltip: true,
    isMonoSize: false,
    width: '100%',
    height: '600',
};

export const TOP_STORIES_WIDGET_CONFIG = {
    displayMode: 'regular',
    feedMode: 'market',
    colorTheme: 'dark',
    isTransparent: true,
    locale: 'en',
    market: 'stock',
    width: '100%',
    height: '600',
};

export const MARKET_DATA_WIDGET_CONFIG = {
    title: 'Stocks',
    width: '100%',
    height: 600,
    locale: 'en',
    showSymbolLogo: true,
    colorTheme: 'dark',
    isTransparent: false,
    backgroundColor: '#0F0F0F',
    symbolsGroups: [
        {
            name: 'Technology',
            symbols: [
                { name: 'TWSE:2330', displayName: 'TSMC' },
                { name: 'TWSE:2454', displayName: 'MediaTek' },
                { name: 'TWSE:2357', displayName: 'Asustek' },
                { name: 'TWSE:2382', displayName: 'Quanta' },
                { name: 'TWSE:3008', displayName: 'Largan' },
                { name: 'TWSE:2303', displayName: 'UMC' },
            ],
        },
        {
            name: 'Financial',
            symbols: [
                { name: 'TWSE:2881', displayName: 'Fubon Financial' },
                { name: 'TWSE:2882', displayName: 'Cathay Financial' },
                { name: 'TWSE:2886', displayName: 'Mega Financial' },
                { name: 'TWSE:2891', displayName: 'CTBC Financial' },
                { name: 'TWSE:2880', displayName: 'Hua Nan Financial' },
                { name: 'TWSE:2884', displayName: 'E.Sun Financial' },
            ],
        },
        {
            name: 'Manufacturing',
            symbols: [
                { name: 'TWSE:2317', displayName: 'Hon Hai' },
                { name: 'TWSE:2308', displayName: 'Delta Electronics' },
                { name: 'TWSE:2327', displayName: 'Yageo' },
                { name: 'TWSE:2301', displayName: 'Lite-On' },
                { name: 'TWSE:2324', displayName: 'Compal' },
            ],
        },
    ],
};

export const SYMBOL_INFO_WIDGET_CONFIG = (symbol: string) => ({
    symbol: symbol.toUpperCase(),
    colorTheme: 'dark',
    isTransparent: true,
    locale: 'en',
    width: '100%',
    height: 170,
});

export const CANDLE_CHART_WIDGET_CONFIG = (symbol: string) => ({
    allow_symbol_change: false,
    calendar: false,
    details: true,
    hide_side_toolbar: true,
    hide_top_toolbar: false,
    hide_legend: false,
    hide_volume: false,
    hotlist: false,
    interval: 'D',
    locale: 'en',
    save_image: false,
    style: 1,
    symbol: symbol.toUpperCase(),
    theme: 'dark',
    timezone: 'Etc/UTC',
    backgroundColor: '#141414',
    gridColor: '#141414',
    watchlist: [],
    withdateranges: false,
    compareSymbols: [],
    studies: [],
    width: '100%',
    height: 600,
});

export const BASELINE_WIDGET_CONFIG = (symbol: string) => ({
    allow_symbol_change: false,
    calendar: false,
    details: false,
    hide_side_toolbar: true,
    hide_top_toolbar: false,
    hide_legend: false,
    hide_volume: false,
    hotlist: false,
    interval: 'D',
    locale: 'en',
    save_image: false,
    style: 10,
    symbol: symbol.toUpperCase(),
    theme: 'dark',
    timezone: 'Etc/UTC',
    backgroundColor: '#141414',
    gridColor: '#141414',
    watchlist: [],
    withdateranges: false,
    compareSymbols: [],
    studies: [],
    width: '100%',
    height: 600,
});

export const TECHNICAL_ANALYSIS_WIDGET_CONFIG = (symbol: string) => ({
    symbol: symbol.toUpperCase(),
    colorTheme: 'dark',
    isTransparent: 'true',
    locale: 'en',
    width: '100%',
    height: 400,
    interval: '1h',
    largeChartUrl: '',
});

export const COMPANY_PROFILE_WIDGET_CONFIG = (symbol: string) => ({
    symbol: symbol.toUpperCase(),
    colorTheme: 'dark',
    isTransparent: 'true',
    locale: 'en',
    width: '100%',
    height: 440,
});

export const COMPANY_FINANCIALS_WIDGET_CONFIG = (symbol: string) => ({
    symbol: symbol.toUpperCase(),
    colorTheme: 'dark',
    isTransparent: 'true',
    locale: 'en',
    width: '100%',
    height: 464,
    displayMode: 'regular',
    largeChartUrl: '',
});

// Taiwan Stock Exchange popular symbols (4-digit codes)
export const POPULAR_TAIWAN_STOCK_SYMBOLS = [
    // Technology & Semiconductors
    '2330', // TSMC (Taiwan Semiconductor)
    '2454', // MediaTek
    '2303', // United Microelectronics (UMC)
    '3008', // Largan Precision
    '2408', // Nanya Technology
    '2377', // Micro-Star International (MSI)
    '2357', // Asustek Computer
    '3034', // Novatek Microelectronics
    '2379', // Realtek Semiconductor
    '2382', // Quanta Computer

    // Financial Services
    '2881', // Fubon Financial
    '2882', // Cathay Financial
    '2886', // Mega Financial
    '2891', // CTBC Financial
    '2880', // Hua Nan Financial
    '2884', // E.Sun Financial
    '2885', // Yuanta Financial
    '2887', // Taishin Financial

    // Manufacturing & Electronics
    '2317', // Hon Hai Precision (Foxconn)
    '2308', // Delta Electronics
    '2327', // Yageo Corporation
    '2301', // Lite-On Technology
    '2324', // Compal Electronics
    '2354', // Foxconn Technology
    '2395', // Advantech

    // Telecommunications
    '2412', // Chunghwa Telecom
    '3045', // Taiwan Mobile
    '4904', // Far EasTone

    // Traditional Industries
    '2002', // China Steel
    '1301', // Formosa Plastics
    '1303', // Nan Ya Plastics
    '2207', // Hotai Motor

    // Retail & Consumer
    '2912', // President Chain Store
    '2915', // Mercuries Life Insurance

    // Shipping & Logistics
    '2603', // Evergreen Marine
    '2609', // Yang Ming Marine

    // Energy
    '1101', // Taiwan Cement
];

// Keep old export for backwards compatibility during migration
export const POPULAR_STOCK_SYMBOLS = POPULAR_TAIWAN_STOCK_SYMBOLS;

export const NO_MARKET_NEWS =
    '<p class="mobile-text" style="margin:0 0 20px 0;font-size:16px;line-height:1.6;color:#4b5563;">No market news available today. Please check back tomorrow.</p>';

export const WATCHLIST_TABLE_HEADER = [
    'Company',
    'Symbol',
    'Price',
    'Change',
    'Market Cap',
    'P/E Ratio',
    'Alert',
    'Action',
];