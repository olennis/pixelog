import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync } from 'fs'
import { resolve } from 'path'

/** manifest.json과 package.json 버전이 다르면 빌드를 멈춘다 (웹스토어 버전 = 릴리스 태그) */
function manifestVersionGuard(): Plugin {
  return {
    name: 'manifest-version-guard',
    buildStart() {
      const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8'))
      const manifest = JSON.parse(readFileSync(resolve(__dirname, 'public/manifest.json'), 'utf8'))
      if (pkg.version !== manifest.version) {
        this.error(
          `버전 불일치: package.json ${pkg.version} ≠ public/manifest.json ${manifest.version}`
        )
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), manifestVersionGuard()],
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
    },
  },
})
