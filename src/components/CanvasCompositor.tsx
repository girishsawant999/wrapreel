import { useCallback, useEffect, useRef } from "react";
import * as THREE from "three";
import { useAnimationFrame } from "../hooks/useAnimationFrame";
import { usePlayer } from "../hooks/usePlayer";

// ── Rounded rectangle helper ──────────────────────────────────────────────

function applyCoverTexture(tex: THREE.Texture, texW: number, texH: number, canvasW: number, canvasH: number) {
  const imageAspect = texW / texH;
  const canvasAspect = canvasW / canvasH;

  if (canvasAspect > imageAspect) {
    // Canvas is wider than image, cut off top/bottom
    tex.repeat.set(1, imageAspect / canvasAspect);
    tex.offset.set(0, (1 - tex.repeat.y) / 2);
  } else {
    // Canvas is taller than image, cut off left/right
    tex.repeat.set(canvasAspect / imageAspect, 1);
    tex.offset.set((1 - tex.repeat.x) / 2, 0);
  }
}

function createRoundedRectGeometry(
  w: number,
  h: number,
  r: number,
): THREE.ShapeGeometry {
  r = Math.min(r, w / 2, h / 2); // clamp so radius never exceeds half-side

  const shape = new THREE.Shape();
  shape.moveTo(r, 0);
  shape.lineTo(w - r, 0);
  if (r > 0) shape.absarc(w - r, r, r, -Math.PI / 2, 0, false);
  shape.lineTo(w, h - r);
  if (r > 0) shape.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(r, h);
  if (r > 0) shape.absarc(r, h - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(0, r);
  if (r > 0) shape.absarc(r, r, r, Math.PI, Math.PI * 1.5, false);

  const geo = new THREE.ShapeGeometry(shape, 32);

  // Re-map UVs to [0,1] range so the video texture maps correctly
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / w, pos.getY(i) / h);
  }
  uv.needsUpdate = true;

  return geo;
}

/**
 * Renders a Three.js scene with:
 *  - An orthographic camera looking at a 2D plane
 *  - A full-canvas background plane (texture from uploaded image)
 *  - A video plane positioned according to videoPosition (normalized 0–1)
 *
 * On every frame the VideoTexture is updated and currentTime is synced
 * back into React context.
 */
export default function CanvasCompositor() {
  const { state, dispatch, videoRef } = usePlayer();
  const containerRef = useRef<HTMLDivElement>(null);

  // Three.js refs — persisted across renders, cleaned up on unmount
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const bgMeshRef = useRef<THREE.Mesh | null>(null);
  const videoMeshRef = useRef<THREE.Mesh | null>(null);
  const bgTextureRef = useRef<THREE.Texture | null>(null);
  const videoTextureRef = useRef<THREE.VideoTexture | null>(null);

  // Canvas logical size (16:9)
  const CANVAS_W = 1920;
  const CANVAS_H = 1080;

  // ── Initialise scene, renderer, camera ──────────────────────────────────

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Orthographic camera spanning [0, CANVAS_W] x [0, CANVAS_H]
    const camera = new THREE.OrthographicCamera(
      0,
      CANVAS_W,
      CANVAS_H,
      0,
      0.1,
      10,
    );
    camera.position.z = 1;
    cameraRef.current = camera;

    // Background plane (full canvas)
    const bgGeo = new THREE.PlaneGeometry(CANVAS_W, CANVAS_H);
    const bgMat = new THREE.MeshBasicMaterial({ color: 0x1a1a2e });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.position.set(CANVAS_W / 2, CANVAS_H / 2, 0);
    scene.add(bgMesh);
    bgMeshRef.current = bgMesh;

    // Video plane (initially invisible, sized later)
    const vidGeo = new THREE.PlaneGeometry(1, 1);
    const vidMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const vidMesh = new THREE.Mesh(vidGeo, vidMat);
    vidMesh.position.z = 0.1; // in front of background
    vidMesh.visible = false;
    scene.add(vidMesh);
    videoMeshRef.current = vidMesh;

    // Responsive sizing
    const resize = () => {
      const containerW = container.clientWidth;
      const containerH = container.clientHeight;

      const aspect = containerW / containerH;
      const targetAspect = CANVAS_W / CANVAS_H;

      let w, h;
      if (aspect > targetAspect) {
        // Container is wider than 16:9, fit to height
        h = containerH;
        w = h * targetAspect;
      } else {
        // Container is taller than 16:9, fit to width
        w = containerW;
        h = w / targetAspect;
      }

      renderer.setSize(w, h);
      renderer.domElement.classList.add("rounded-xl", "shadow-lg");

      // Keep camera exactly on the 16:9 canvas
      camera.left = 0;
      camera.right = CANVAS_W;
      camera.top = CANVAS_H;
      camera.bottom = 0;
      camera.updateProjectionMatrix();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    return () => {
      ro.disconnect();
      renderer.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      vidGeo.dispose();
      vidMat.dispose();
      renderer.domElement.remove();
      rendererRef.current = null;
    };
  }, []); // mount once

  // ── Load background texture ─────────────────────────────────────────────

  useEffect(() => {
    const mesh = bgMeshRef.current;
    if (!mesh || !state.backgroundUrl) return;

    const loader = new THREE.TextureLoader();
    loader.load(state.backgroundUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      // Object-fit cover (assuming the loaded image provides its dimensions)
      applyCoverTexture(tex, tex.image.width, tex.image.height, CANVAS_W, CANVAS_H);

      // Dispose old
      bgTextureRef.current?.dispose();
      bgTextureRef.current = tex;
      (mesh.material as THREE.MeshBasicMaterial).map = tex;
      (mesh.material as THREE.MeshBasicMaterial).color.set(0xffffff);
      (mesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
    });

    return () => {
      bgTextureRef.current?.dispose();
      bgTextureRef.current = null;
    };
  }, [state.backgroundUrl]);

  // ── Create / sync hidden <video> element ────────────────────────────────

  useEffect(() => {
    if (!state.videoUrl) return;

    const video = document.createElement("video");
    video.src = state.videoUrl;
    video.crossOrigin = "anonymous";
    video.playsInline = true;
    video.preload = "auto";
    video.muted = false;
    video.volume = state.playback.volume;
    video.loop = false;

    video.addEventListener("loadedmetadata", () => {
      dispatch({ type: "SET_DURATION", duration: video.duration });
      if (videoTextureRef.current) {
        applyCoverTexture(videoTextureRef.current, video.videoWidth, video.videoHeight, CANVAS_W, CANVAS_H);
      }
    });

    video.addEventListener("ended", () => {
      dispatch({ type: "PAUSE" });
    });

    videoRef.current = video;

    // Create VideoTexture
    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (video.videoWidth && video.videoHeight) {
      applyCoverTexture(tex, video.videoWidth, video.videoHeight, CANVAS_W, CANVAS_H);
    }
    videoTextureRef.current?.dispose();
    videoTextureRef.current = tex;

    const mesh = videoMeshRef.current;
    if (mesh) {
      (mesh.material as THREE.MeshBasicMaterial).map = tex;
      (mesh.material as THREE.MeshBasicMaterial).color.set(0xffffff);
      (mesh.material as THREE.MeshBasicMaterial).needsUpdate = true;
      mesh.visible = true;
    }

    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      videoRef.current = null;
      videoTextureRef.current?.dispose();
      videoTextureRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.videoUrl, dispatch, videoRef]);

  // ── Sync playback state → <video> element ──────────────────────────────

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (state.playback.isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [state.playback.isPlaying, videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.playbackRate = state.playback.speed;
  }, [state.playback.speed, videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.volume = state.playback.volume;
  }, [state.playback.volume, videoRef]);

  // ── Update video plane geometry, position & rounding from padding ─────────

  useEffect(() => {
    const mesh = videoMeshRef.current;
    if (!mesh) return;

    // Use padding and rounding from context to inset the video
    const padding = state.videoPadding;
    const rounding = state.videoRounding;
    const pw = Math.max(1, CANVAS_W - 2 * padding);
    const ph = Math.max(1, CANVAS_H - 2 * padding);

    // Dispose old geometry
    mesh.geometry.dispose();

    // Create new rounded rect geometry at actual pixel size
    const geo = createRoundedRectGeometry(pw, ph, rounding);
    mesh.geometry = geo;
    mesh.scale.set(1, 1, 1);

    // Position: shape starts at (0,0)→(pw,ph). Place bottom-left at (padding, padding).
    // Camera: bottom=0, top=CANVAS_H. So (padding, padding) puts the bottom-left edge correctly.
    mesh.position.set(padding, padding, 0.1);
  }, [state.videoPadding, state.videoRounding]);

  // ── Render loop + time sync ─────────────────────────────────────────────

  const renderFrame = useCallback(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;

    // Sync currentTime to context (every frame for smooth word tracking)
    const video = videoRef.current;
    if (video && !video.paused) {
      dispatch({ type: "SET_TIME", time: video.currentTime });
    }

    // Update video texture
    if (videoTextureRef.current) {
      videoTextureRef.current.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }, [dispatch, videoRef]);

  // Always run the render loop (even when paused, so the canvas stays painted)
  useAnimationFrame(renderFrame, true);

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex items-center justify-center overflow-hidden"
    />
  );
}
