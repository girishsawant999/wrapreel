# Getting Started Guide

Welcome to **WrapReel** - a modern video editor and player with transcript synchronization!

---

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **pnpm** 8+ (Install: `npm install -g pnpm`)
- **Modern browser** with WebGL support (Chrome 90+, Firefox 88+, Edge 90+, Safari 15+)

---

## Quick Start

### 1. Installation

Clone the repository and install dependencies:

```bash
cd WrapReel
pnpm install
```

### 2. Development Server

Start the Vite development server:

```bash
pnpm dev
```

The application will open at `http://localhost:5173/` with hot module replacement enabled.

### 3. Build for Production

Create an optimized production build:

```bash
pnpm build
```

Output will be in the `dist/` directory.

### 4. Preview Production Build

Test the production build locally:

```bash
pnpm preview
```

---

## Project Structure

```
WrapReel/
├── public/                      # Static assets
│   └── samples/                 # Sample video, background, transcript
│       ├── sample.webm
│       ├── background.png
│       └── transcript.json
│
├── src/
│   ├── components/              # React components
│   │   ├── CanvasCompositor.tsx    # Three.js video rendering
│   │   ├── TranscriptSidebar.tsx   # Word-level transcript UI
│   │   ├── PlaybackControls.tsx    # Timeline and controls
│   │   ├── PlayerLayout.tsx        # Main layout grid
│   │   ├── FileUpload.tsx          # Drag-and-drop file upload
│   │   ├── DropZone.tsx            # File drop zone component
│   │   ├── RangeInput.tsx          # Custom range slider
│   │   └── ErrorBoundary.tsx       # Error handling boundary
│   │
│   ├── context/                 # React Context providers
│   │   ├── PlayerContext.tsx       # Main provider with reducers
│   │   ├── PlaybackTimeContext.tsx # High-frequency time state
│   │   ├── PlayerConfigContext.tsx # Low-frequency config state
│   │   └── PlayerDispatchContext.tsx # Dispatch + videoRef
│   │
│   ├── hooks/                   # Custom React hooks
│   │   ├── usePlayer.ts            # Context consumers
│   │   ├── usePlayerActions.ts     # Action creators
│   │   └── useAnimationFrame.ts    # RAF hook
│   │
│   ├── services/                # Business logic
│   │   └── videoExporter.ts        # Video export pipeline
│   │
│   ├── utils/                   # Pure utility functions
│   │   ├── canvasRendering.ts      # Canvas drawing functions
│   │   ├── formatTime.ts           # Time formatting
│   │   ├── regions.ts              # Skip region management
│   │   └── validation.ts           # File validation
│   │
│   ├── types/                   # TypeScript types
│   │   ├── index.ts                # Core types and actions
│   │   └── global.d.ts             # Global type declarations
│   │
│   ├── constants.ts             # App-wide constants
│   ├── App.tsx                  # Root component
│   ├── main.tsx                 # React entry point
│   └── index.css                # Global styles
│
├── package.json                 # Dependencies and scripts
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # TypeScript config
├── tailwind.config.js          # Tailwind CSS config
└── eslint.config.js            # ESLint configuration
```

---

## Key Concepts

### 1. Transcript Format

Transcripts must be JSON files with word-level timing:

```json
{
  "text": "Hello world. This is a test.",
  "words": [
    { "text": "Hello", "start": 0.0, "end": 0.5, "type": "word" },
    { "text": " ", "start": 0.5, "end": 0.6, "type": "spacing" },
    { "text": "world", "start": 0.6, "end": 1.0, "type": "word" },
    { "text": ".", "start": 1.0, "end": 1.1, "type": "punctuation" }
  ]
}
```

**Word Types:**

- `"word"` - Regular word
- `"punctuation"` - Punctuation marks
- `"spacing"` - Whitespace (for accurate positioning)

### 2. Sample Files

Place sample files in `public/samples/`:

- **`sample.webm`** - Video file (any format supported by browser)
- **`background.png`** - Background image
- **`transcript.json`** - Word-level transcript

The app auto-loads these on startup if available.

### 3. Canvas Composition

The video is rendered in real-time using Three.js:

- Resolution: 1920x1080 (configurable in [constants.ts](src/constants.ts))
- Video padding: 80px (adjustable in UI)
- Corner rounding: 24px (adjustable in UI)
- Background: Cover mode (fills without distortion)

### 4. Region Skipping

Click and drag across words in the transcript to skip regions:

1. Click starting word → "Skip from..."
2. Click ending word → Region added to skip list
3. During playback, skipped regions are jumped over
4. During export, skipped regions are removed entirely

---

## Development Workflow

### Running Type Checks

```bash
pnpm exec tsc -b
```

### Linting

```bash
pnpm lint
```

### Hot Module Replacement

Vite supports HMR out of the box. Changes to React components, styles, and most code will hot-reload without losing state.

### Debugging Tips

1. **React DevTools**: Install the browser extension for component inspection
2. **Redux DevTools**: Not needed (using Context), but consider adding for time-travel debugging
3. **Three.js Inspector**: Install [Spector.js](https://spector.babylonjs.com/) for WebGL debugging
4. **Console Logging**: Most errors are caught by ErrorBoundary and logged

---

## Common Tasks

### Adding a New Action

1. Define action type in [types/index.ts](src/types/index.ts):

```typescript
export type PlayerAction =
  | { type: "MY_ACTION"; payload: string }
  | // ... existing actions
```

2. Handle in reducer ([context/PlayerContext.tsx](src/context/PlayerContext.tsx)):

```typescript
case "MY_ACTION":
  return { ...state, myField: action.payload };
```

3. Create action creator ([hooks/usePlayerActions.ts](src/hooks/usePlayerActions.ts)):

```typescript
const myAction = useCallback(
  (payload: string) => {
    dispatch({ type: "MY_ACTION", payload });
  },
  [dispatch],
);
```

### Adding a New UI Component

1. Create component in `src/components/`
2. Import contexts via `usePlayer` hooks:

```typescript
import { usePlayerConfig, usePlayerDispatch } from "@/hooks/usePlayer";

function MyComponent() {
  const config = usePlayerConfig();
  const { dispatch } = usePlayerDispatch();
  // ...
}
```

3. Add to layout in [PlayerLayout.tsx](src/components/PlayerLayout.tsx)

### Changing Canvas Resolution

Edit [constants.ts](src/constants.ts):

```typescript
export const CANVAS_WIDTH = 2560; // 2K
export const CANVAS_HEIGHT = 1440;
```

All rendering automatically scales.

### Adding a New File Type

1. Update validation in [utils/validation.ts](src/utils/validation.ts)
2. Update file input in [FileUpload.tsx](src/components/FileUpload.tsx)
3. Handle in reducer as needed

---

## Keyboard Shortcuts

- **Space** - Play/Pause
- **Arrow Left** - Skip backward 5 seconds
- **Arrow Right** - Skip forward 5 seconds
- **Click word** - Jump to that timestamp

---

## Troubleshooting

### Issue: Video won't load

**Solution:**

- Ensure video format is supported (WebM, MP4 with H.264)
- Check browser console for CORS errors
- Verify file isn't corrupted

### Issue: Export fails or produces corrupted video

**Solution:**

- Check that MediaRecorder is supported: `MediaRecorder.isTypeSupported('video/webm')`
- Try a different browser (Chrome has best support)
- Ensure video source allows canvas capture (no DRM)
- Check available disk space

### Issue: Transcript doesn't sync

**Solution:**

- Verify JSON format matches expected schema
- Check that `start` and `end` times are in seconds
- Ensure times are monotonically increasing
- Validate with [validation.ts](src/utils/validation.ts) functions

### Issue: Poor performance during playback

**Solution:**

- Lower canvas resolution in `constants.ts`
- Reduce `videoPadding` value
- Close other browser tabs
- Check GPU acceleration is enabled in browser settings

### Issue: Audio missing in export

**Solution:**

- Grant microphone permission when prompted (needed for Web Audio API)
- If using Firefox, enable `media.navigator.streams.fake` in `about:config`
- Check that source video has audio track

---

## Browser Compatibility

| Feature          | Chrome | Firefox | Safari   | Edge   |
| ---------------- | ------ | ------- | -------- | ------ |
| Video Playback   | ✅ 90+ | ✅ 88+  | ✅ 15+   | ✅ 90+ |
| Canvas Rendering | ✅ 90+ | ✅ 88+  | ✅ 15+   | ✅ 90+ |
| MediaRecorder    | ✅ 90+ | ✅ 88+  | ⚠️ 14.1+ | ✅ 90+ |
| Web Audio API    | ✅ 90+ | ✅ 88+  | ✅ 15+   | ✅ 90+ |

⚠️ = Limited codec support

---

## Performance Tips

1. **Use WebM videos** for best performance (native browser support)
2. **Limit transcript size** - Very long transcripts (>10,000 words) may lag
3. **Close DevTools** during export for max performance
4. **Use production build** for final testing (dev build is slower)
5. **Hardware acceleration** - Enable in browser settings

---

## Deployment

### Static Hosting (Recommended)

The app is a static SPA. Deploy to:

- **Vercel**: `vercel deploy`
- **Netlify**: `netlify deploy --dir=dist`
- **GitHub Pages**: Use `gh-pages` branch
- **Cloudflare Pages**: Connect repo and set build command

### Configuration

No environment variables needed. All configuration is in [constants.ts](src/constants.ts).

### Build Optimization

The Vite config includes:

- Code splitting
- Asset optimization
- Tree shaking
- Minification

---

## Contributing

### Code Style

- **Formatting**: Use Prettier with default settings
- **Linting**: Follow ESLint configuration
- **Imports**: Use `@/` alias for `src/` directory
- **Component naming**: PascalCase for files and exports
- **Types**: Explicit return types on functions

### Pull Request Process

1. Create a feature branch
2. Make changes with clear commit messages
3. Run tests and linting
4. Update documentation if needed
5. Submit PR with description of changes

---

## Resources

### Learning Materials

- **React**: [React Docs](https://react.dev)
- **TypeScript**: [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- **Three.js**: [Three.js Journey](https://threejs-journey.com)
- **Vite**: [Vite Guide](https://vitejs.dev/guide/)
- **Tailwind CSS**: [Tailwind Docs](https://tailwindcss.com/docs)

### API References

- [MediaRecorder API](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [HTMLVideoElement](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement)

---

## Support

For issues and questions:

- Check existing issues on GitHub
- Review this documentation
- Inspect browser console for errors
- Use React DevTools for debugging

---

## License

See [LICENSE](LICENSE) file for details.

---

**Happy coding! 🚀**
