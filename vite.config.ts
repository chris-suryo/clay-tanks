import { defineConfig } from 'vite'
export default defineConfig({
  define: {
    __BUILD_ID__: JSON.stringify(process.env.VERCEL_GIT_COMMIT_SHA?.match(/^[a-f0-9]{8}/)?.[0] ?? '4.0.1'),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/three/')) return 'three'
        },
      },
    },
  },
})
