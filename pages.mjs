import {copyFileSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
copyFileSync('dist/index.html','index.html')
const hash=createHash('sha256')
for(const f of ['index.html','manifest.webmanifest','icon-192.png','icon-512.png','worker.js'])hash.update(readFileSync(f))
writeFileSync('sw.js',readFileSync('worker.js','utf8').replace('__BUILD__',hash.digest('hex').slice(0,16)))
