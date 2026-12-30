import { defineConfig } from 'vite';
import tailwind from '@tailwindcss/postcss';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    base: './',
    publicDir: false,
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    css: { postcss: { plugins: [tailwind()] } },
    plugins: [{
        name: 'robotics-system-fonts',
        enforce: 'pre',
        transform(code, id) {
            if (id.endsWith('/styles/index.css')) {
                return code.replace(/@font-face\s*\{[^}]*\}/g, '')
                    .replaceAll("Inter, 'Inter Fallback', sans-serif", 'system-ui, sans-serif');
            }
        },
    }],
    build: { outDir: 'dist-robotics', modulePreload: false, license: true },
});
