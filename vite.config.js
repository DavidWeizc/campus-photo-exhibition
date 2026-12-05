import { defineConfig } from 'vite';

export default defineConfig({
  // 使用相对路径，确保 build 后的 dist/ 在任意本地静态服务器或子目录下都能正确加载 JSON 与图片素材
  base: './',
  server: {
    host: '127.0.0.1',
    port: 5173,
    open: false,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
});
