# Architecture Documentation

## Overview

**WrapReel** is a browser-based video editor and player that synchronizes video playback with word-level transcripts. It features real-time canvas composition using Three.js, transcript-driven navigation, region skipping, and high-quality video export capabilities.

### Core Features

- 🎬 Canvas-based video composition with rounded corners and padding
- 📝 Word-level transcript synchronization with auto-scroll
- ⏭️ Smart region skipping for editing workflows
- 📤 High-quality video export with audio preservation
- ⌨️ Keyboard shortcuts for efficient editing
- 🎨 Custom background image support

---

## Technology Stack

### Frontend Framework

- **React 19.2** - UI framework with concurrent features
- **TypeScript 5.9** - Type-safe development
- **Vite 8** - Lightning-fast build tool and dev server

### Rendering & Graphics

- **Three.js 0.183** - WebGL-based canvas rendering
- **Canvas API** - Offscreen rendering for video export

### UI & Styling

- **Tailwind CSS 4.2** - Utility-first styling
- **@phosphor-icons/react** - Icon library
- **clsx** - Conditional class name utility

### Media APIs

- **HTMLVideoElement** - Native video playback
- **MediaRecorder API** - Video export and capture
- **Web Audio API** - Audio routing for exports

---

## Architecture Patterns

### 1. State Management: Context + Reducer Pattern

The application uses a **split-state architecture** to optimize performance:

#### High-Frequency State (PlaybackTime)

```typescript
interface PlaybackTime {
  currentTime: number; // Updates every 50ms
  duration: number;
}
```

- Synced from video element via `requestAnimationFrame`
- Throttled updates (50ms) to prevent excessive re-renders
- Only affects time-dependent components (timeline, transcript highlighting)

#### Low-Frequency State (PlayerConfig)

```typescript
interface PlayerConfig {
  isPlaying: boolean;
  speed: number;
  volume: number;
  transcript: Transcript | null;
  videoPadding: number;
  videoRounding: number;
  videoFileName: string | null;
  backgroundFileName: string | null;
  videoUrl: string | null;
  backgroundUrl: string | null;
  exporting: boolean;
  exportProgress: number;
  skippedRegions: SkipRegion[];
}
```

- Changes only on user actions (play, pause, load file, etc.)
- Managed via reducer for predictable state transitions

#### Context Hierarchy

```
PlayerProvider
├── PlayerDispatchContext (dispatch + videoRef)
├── PlayerConfigContext (config state)
└── PlaybackTimeContext (time state)
```

**Benefits:**

- Prevents 60fps React re-renders
- Clean separation of concerns
- Type-safe action dispatch
- Easy to test and debug

---

### 2. Component Architecture

#### Composition Strategy

```
App (Provider)
└── AppContent
    ├── FileUpload (initial state)
    └── PlayerLayout (main UI)
        ├── TranscriptSidebar
        ├── CanvasCompositor
        └── PlaybackControls
```

#### Key Components

##### **CanvasCompositor** ([CanvasCompositor.tsx](src/components/CanvasCompositor.tsx))

- Three.js scene management
- Real-time video texture rendering
- Responsive canvas scaling
- Rounded rectangle geometry generation
- Background image composition

**Rendering Pipeline:**

1. Create Three.js scene with orthographic camera
2. Load background texture (cover mode)
3. Create video texture from `<video>` element
4. Generate rounded rectangle geometry
5. Render loop syncs with video playback rate
6. Auto-pause rendering when video is paused

##### **TranscriptSidebar** ([TranscriptSidebar.tsx](src/components/TranscriptSidebar.tsx))

- Word-level highlighting via binary search
- Auto-scroll to active word
- Click-to-seek functionality
- Region selection for skipping
- Paragraph grouping based on sentence breaks

**Performance Optimizations:**

- Binary search for O(log n) word lookup
- Memoized paragraph groups
- Ref-based scroll to avoid layout thrashing

##### **PlayerLayout** ([PlayerLayout.tsx](src/components/PlayerLayout.tsx))

- Grid-based responsive layout
- Keyboard shortcut handling (Space, Arrow keys)
- Auto-skip region detection and execution

##### **PlaybackControls** ([PlaybackControls.tsx](src/components/PlaybackControls.tsx))

- Timeline scrubbing
- Speed controls (0.5x, 1x, 1.5x, 2x)
- Volume control
- Export button with progress indicator
- Visual feedback for skipped regions

---

### 3. Video Export Pipeline

Located in [videoExporter.ts](src/services/videoExporter.ts), this is a sophisticated export system that handles:

#### Export Process

1. **Setup Phase**
   - Create offscreen canvas (1920x1080)
   - Load background image
   - Create hidden `<video>` element
2. **Audio Routing**
   - Use Web Audio API to route audio through MediaStreamDestination
   - Fallback to video element's captureStream if unavailable
3. **Rendering Loop**
   - Start `requestAnimationFrame` loop
   - Render each frame to canvas using `renderExportFrame`
   - Skip frames within skipped regions (no rendering, faster export)
4. **Stream Capture**
   - Capture canvas stream at 30fps
   - Add audio track from Web Audio destination
   - Feed into MediaRecorder with VP9/VP8 codec selection
5. **Progress Tracking**
   - Monitor video currentTime vs duration
   - Account for skipped regions in progress calculation
   - Dispatch progress updates every 100ms
6. **Finalization**
   - Stop recorder and collect blob chunks
   - Create download link
   - Trigger browser download
   - Clean up resources

#### Codec Selection Priority

```typescript
const EXPORT_MIME_TYPES = [
  "video/webm;codecs=vp9,opus", // Best quality
  "video/webm;codecs=vp8,opus", // Fallback
  "video/webm", // Broad compatibility
];
```

**Key Features:**

- Non-blocking export (doesn't freeze UI)
- Cancelable operation
- Skipped regions are truly removed (not muted)
- Audio preservation through Web Audio API
- Progress reporting

---

### 4. Data Flow

#### File Upload Flow

```
User selects files
  ↓
FileUpload component creates object URLs
  ↓
Dispatch LOAD_VIDEO / LOAD_BACKGROUND / LOAD_TRANSCRIPT
  ↓
PlayerConfig updated
  ↓
App detects all files loaded
  ↓
Switch to PlayerLayout
```

#### Playback Flow

```
User clicks play
  ↓
usePlayerActions.togglePlay()
  ↓
videoRef.current.play() + dispatch PLAY
  ↓
CanvasCompositor's useAnimationFrame hook
  ↓
Read video.currentTime
  ↓
Dispatch SET_TIME (throttled 50ms)
  ↓
PlaybackTimeContext updates
  ↓
TranscriptSidebar finds active word
  ↓
CanvasCompositor renders frame
```

#### Region Skipping Flow

```
User selects word range in TranscriptSidebar
  ↓
dispatch SKIP_REGION
  ↓
mergeRegions() combines overlapping regions
  ↓
PlayerConfig.skippedRegions updated
  ↓
PlayerLayout useEffect detects currentTime in skipped region
  ↓
seek(region.end)
  ↓
Video jumps forward
```

---

## Critical Utilities

### Region Management ([regions.ts](src/utils/regions.ts))

**`mergeRegions(regions)`**

- Combines overlapping/adjacent skip regions
- Ensures minimal set of non-overlapping regions
- Used when adding new skip regions

**`subtractRegion(regions, regionToRemove)`**

- Removes a region from existing set
- Handles partial overlap by splitting regions
- Used when un-skipping a region

**`totalSkippedDuration(regions)`**

- Calculates total time removed
- Used for export progress calculation

### Canvas Rendering ([canvasRendering.ts](src/utils/canvasRendering.ts))

**`renderExportFrame(ctx, bgImg, video, padding, rounding)`**

- Draws background (cover mode)
- Draws video with padding and rounded corners
- Used by both CanvasCompositor and videoExporter

### Time Formatting ([formatTime.ts](src/utils/formatTime.ts))

**`formatTime(seconds)`**

- Converts seconds to MM:SS or HH:MM:SS
- Used throughout UI for time display

---

## Performance Considerations

### 1. Time State Throttling

- Video currentTime updates at 60fps
- Throttled to 50ms (20Hz) before dispatching to React
- Prevents 60 re-renders/second across the component tree

### 2. Memoization Strategy

- `PlayerLayout`: Memoized to prevent unnecessary re-renders
- Transcript grouping: Memoized based on transcript identity
- Active word index: Memoized with useMemo + binary search

### 3. Ref-Based Optimizations

- Keyboard handlers use refs to avoid re-registration
- Canvas rendering refs prevent closure over stale state
- VideoRef shared via context (not passed as prop)

### 4. Animation Loop

- Single `requestAnimationFrame` loop in CanvasCompositor
- Pauses rendering when video is paused (via needsRenderRef)
- Uses Three.js for efficient WebGL rendering

### 5. Export Optimization

- Skipped regions skip rendering entirely
- Offscreen canvas prevents UI disruption
- Web Audio routing preserves audio quality
- Progress updates throttled to 100ms

---

## Type Safety

### Core Types ([types/index.ts](src/types/index.ts))

All state and actions are strictly typed:

- **Word**: Individual word timing data
- **Transcript**: Complete transcript structure
- **PlaybackTime**: Time-specific state
- **PlayerConfig**: Configuration state
- **PlayerAction**: Discriminated union of 15 action types
- **SkipRegion**: Time range for skipping

TypeScript ensures:

- No invalid actions can be dispatched
- State transitions are type-checked
- Props are validated at compile time
- IDE autocomplete and refactoring support

---

## Constants Configuration

All magic numbers are defined in [constants.ts](src/constants.ts):

```typescript
CANVAS_WIDTH = 1920; // Export resolution
CANVAS_HEIGHT = 1080;
PLAYBACK_SPEEDS = [0.5, 1, 1.5, 2];
DEFAULT_VIDEO_PADDING = 80; // Pixels
DEFAULT_VIDEO_ROUNDING = 24; // Border radius
TIME_SYNC_INTERVAL_MS = 50; // State update throttle
EXPORT_FPS = 30; // Export frame rate
```

---

## Browser API Usage

### Required APIs

- **Canvas 2D / WebGL** - Rendering
- **HTMLVideoElement** - Playback
- **FileReader** - File upload
- **URL.createObjectURL** - Blob URL generation
- **MediaRecorder** - Video export
- **Web Audio API** - Audio routing (graceful degradation)
- **ResizeObserver** - Responsive canvas sizing

### Graceful Degradation

- Web Audio API failure → Falls back to muted export
- MediaRecorder codec support → Tries VP9 → VP8 → basic WebM
- Background image load failure → Solid color fallback

---

## Security Considerations

1. **CORS Headers**: All loaded media requires CORS support for canvas export
2. **CSP**: Application requires `blob:` URLs for file uploads
3. **XSS**: No direct DOM manipulation outside React
4. **File Validation**: Basic validation in [validation.ts](src/utils/validation.ts)

---

## Testing Strategy

While no tests are currently implemented, the architecture supports:

- **Unit Tests**: Pure functions (regions, formatTime, canvasRendering)
- **Integration Tests**: Reducers with action sequences
- **Component Tests**: React Testing Library for UI components
- **E2E Tests**: Playwright for full user workflows

---

## Future Enhancements

Potential architectural improvements:

1. **Web Workers**: Move export rendering to worker thread
2. **IndexedDB**: Persist projects and transcripts
3. **WebCodecs API**: Replace MediaRecorder for better export control
4. **Collaborative Editing**: Real-time transcript editing
5. **Undo/Redo**: Implement command pattern for state changes
6. **Waveform Visualization**: Audio waveform in timeline

---

## Additional Resources

- [Three.js Documentation](https://threejs.org/docs/)
- [MediaRecorder API](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder)
- [Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
