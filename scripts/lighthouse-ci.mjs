import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { chromiumEnvironment } from './chromium.mjs';

const require=createRequire(import.meta.url);
const environment=await chromiumEnvironment();
const child=spawn(process.execPath,[require.resolve('@lhci/cli/src/cli.js'),'autorun'],{stdio:'inherit',env:{...process.env,CHROME_PATH:environment.executablePath}});
child.on('exit',(code)=>{process.exitCode=code??1;});
