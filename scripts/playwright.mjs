import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { chromiumEnvironment } from './chromium.mjs';

const require=createRequire(import.meta.url);
const environment=await chromiumEnvironment();
const args=process.argv.slice(2);
if(!args.some((arg)=>arg.startsWith('--project'))&&!process.env.PLAYWRIGHT_ALL)args.push('--project=chromium');
const child=spawn(process.execPath,[require.resolve('@playwright/test/cli'),'test',...args],{stdio:'inherit',env:{...process.env,CHROME_PATH:environment.executablePath}});
child.on('exit',(code)=>{process.exitCode=code??1;});
