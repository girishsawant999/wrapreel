# WrapReel

A modern browser-based video editor and player with word-level transcript synchronization, built with React, TypeScript, Three.js, and Vite.

## ✨ Features

- 🎬 **Canvas-based video composition** - Real-time rendering with Three.js and WebGL
- 📝 **Word-level transcript sync** - Click any word to jump to that timestamp
- ⏭️ **Smart region skipping** - Select and skip sections during playback and export
- 📤 **High-quality video export** - Export edited videos with audio preservation
- 🎨 **Custom styling** - Adjustable padding, rounded corners, and background images
- ⌨️ **Keyboard shortcuts** - Efficient editing with Space, Arrow keys, and more
- 🎯 **Auto-scroll transcript** - Follows along as the video plays

## 📚 Documentation

- **[Getting Started Guide](GETTING-STARTED.md)** - Installation, setup, and development workflow
- **[Architecture Documentation](ARCHITECTURE.md)** - Technical details, patterns, and implementation

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Build for production
pnpm build
```

## 🛠️ Tech Stack

- **React 19** - UI framework
- **TypeScript 5.9** - Type-safe development
- **Vite 8** - Lightning-fast build tool
- **Three.js** - WebGL rendering
- **Tailwind CSS 4** - Utility-first styling
- **MediaRecorder API** - Video export
- **Web Audio API** - Audio routing

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
