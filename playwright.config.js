import { defineConfig, devices } from '@playwright/test';

const chromium={ browserName:'chromium', launchOptions:{ executablePath:process.env.CHROME_PATH || undefined, args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'] } };
export default defineConfig({
  testDir:'tests/browser', timeout:60000, expect:{timeout:10000}, fullyParallel:false, workers:1, retries:0,
  reporter:[['list'],['html',{outputFolder:'artifacts/playwright-report',open:'never'}]],
  outputDir:'artifacts/playwright-results', snapshotPathTemplate:'tests/visual/{arg}{ext}',
  use:{ baseURL:process.env.BASE_URL||'http://127.0.0.1:5173', viewport:{width:1440,height:900}, reducedMotion:'reduce', trace:'retain-on-failure', screenshot:'only-on-failure' },
  projects:[
    {name:'chromium',use:chromium},
    {name:'firefox',use:{browserName:'firefox'}},
    {name:'webkit',use:{browserName:'webkit'}},
    {name:'android',use:{...chromium,...devices['Pixel 7']}},
    {name:'iphone',use:{browserName:'webkit',...devices['iPhone 13']}},
    {name:'tablet',use:{...chromium,viewport:{width:768,height:1024}}},
    {name:'1080p',use:{...chromium,viewport:{width:1920,height:1080}}},
    {name:'4k',use:{...chromium,viewport:{width:3840,height:2160}}},
  ],
  webServer:process.env.BASE_URL?undefined:{command:'npm run dev -- --port 5173',url:'http://127.0.0.1:5173',reuseExistingServer:true,timeout:60000},
});
