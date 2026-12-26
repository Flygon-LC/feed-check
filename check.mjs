import fs from 'node:fs';
import {audit,issuesCSV} from './public/audit.mjs';
try{
 const file=process.argv[2];
 if(!file||fs.statSync(file).size>5000000)throw Error('Usage: node check.mjs feed.csv [--csv] (5 MB max)');
 const r=audit(fs.readFileSync(file,'utf8'));
 console.log(process.argv.includes('--csv')?issuesCSV(r.notes):JSON.stringify(r,null,2));
 process.exitCode=r.fix?1:0;
}catch(e){console.error(e.message);process.exitCode=2}
