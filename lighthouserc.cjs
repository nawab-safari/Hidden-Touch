module.exports = {
  ci: {
    collect: {
      url: [process.env.AUDIT_URL || 'http://127.0.0.1:4173/'],
      numberOfRuns: 3,
      startServerCommand: process.env.LHCI_START_SERVER === 'true' ? 'npm run preview -- --port 4173' : undefined,
      startServerReadyPattern: 'Local|ready',
      settings: {
        chromeFlags: '--no-sandbox --disable-setuid-sandbox --disable-dev-shm-usage --ignore-gpu-blocklist --enable-unsafe-swiftshader --use-angle=swiftshader --no-zygote',
        onlyCategories: ['performance','accessibility','best-practices','seo'],
        formFactor: 'mobile',
        screenEmulation: { mobile: true, width: 390, height: 844, deviceScaleFactor: 1, disabled: false },
        throttlingMethod: 'simulate',
        throttling: { rttMs: 40, throughputKbps: 9216, requestLatencyMs: 0, downloadThroughputKbps: 9216, uploadThroughputKbps: 3072, cpuSlowdownMultiplier: 4 },
      },
    },
    assert: { assertions: {
      'largest-contentful-paint': ['error', { maxNumericValue: 2499, aggregationMethod: 'median' }],
      'total-blocking-time': ['error', { maxNumericValue: 199, aggregationMethod: 'median' }],
      'cumulative-layout-shift': ['error', { maxNumericValue: .099, aggregationMethod: 'median' }],
      'total-byte-weight': ['error', { maxNumericValue: 3999999, aggregationMethod: 'median' }],
      'categories:accessibility': ['error', { minScore: .95, aggregationMethod: 'median' }],
      'categories:best-practices': ['error', { minScore: .95, aggregationMethod: 'median' }],
      'categories:seo': ['error', { minScore: .95, aggregationMethod: 'median' }],
    } },
    upload: { target: 'filesystem', outputDir: 'artifacts/lighthouse-ci' },
  },
};
