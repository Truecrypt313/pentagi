// Bundle the local diagnostic independently of the web application and all report files.
import { readFileSync } from 'node:fs';
import { build } from 'vite';

await build({
    configFile:false, publicDir:false,
    build:{
        ssr:'robotics/check.mjs', target:'node24', minify:false,
        outDir:'dist-robotics', emptyOutDir:false,
        rolldownOptions:{ output:{
            entryFileNames:'Robotics-Check.mjs',
            banner:'/*\n'+readFileSync('../LICENSE','utf8')+'*/',
        } },
    },
});
