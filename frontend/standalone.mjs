// Bundle the already-built UI into a single, offline, read-only viewer.
import { readFileSync, writeFileSync } from 'node:fs';
const read = file => readFileSync('dist-robotics/'+file, 'utf8');
let html = read('index.html');
const js = html.match(/src="\.\/(assets\/[^"]+\.js)"/)[1];
const css = html.match(/href="\.\/(assets\/[^"]+\.css)"/)[1];
const licenses = readFileSync('../LICENSE','utf8') + '\n' + read('.vite/license.md');
html = html.replace(/<script type="module"[^>]+><\/script>/, () =>
    '<script type="module">'+read(js).replaceAll('</script', '<\\/script')+'</script>')
    .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>'+read(css)+'</style>')
    .replace('<title>', () => `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'"><title>`);
writeFileSync('dist-robotics/Robotics-Security-AI.html',html+'\n<!--\n'+licenses.replaceAll('-->', '-- >')+'\n-->');
