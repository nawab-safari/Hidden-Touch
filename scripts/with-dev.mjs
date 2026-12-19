import { spawn } from 'node:child_process';

const base=process.env.BASE_URL||'http://127.0.0.1:5173';
let server;
async function available(){try{return (await fetch(base,{signal:AbortSignal.timeout(1500)})).ok;}catch{return false;}}
async function start(){if(process.env.BASE_URL||await available())return;server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','0.0.0.0','--port','5173'],{stdio:['ignore','pipe','pipe']});await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Vite did not start within 30 seconds.')),30000);server.stdout.on('data',(chunk)=>{if(/Local:|ready in/.test(String(chunk))){clearTimeout(timer);resolve();}});server.stderr.on('data',(chunk)=>process.stderr.write(chunk));server.once('exit',(code)=>{clearTimeout(timer);reject(new Error(`Vite exited with ${code}`));});});}
await start();
const child=spawn(process.execPath,['scripts/smoke.mjs'],{stdio:'inherit',env:process.env});
child.on('exit',(code)=>{server?.kill();process.exitCode=code??1;});
