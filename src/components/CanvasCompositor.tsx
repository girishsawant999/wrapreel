import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@/constants";
import { useAnimationFrame } from "@/hooks/useAnimationFrame";
import { usePlayerConfig, usePlayerDispatch } from "@/hooks/usePlayer";
import { useCallback, useEffect, useRef } from "react";
import * as THREE from "three";

// ── Three.js helpers ────────────────────────────────────────────────────────

function applyCoverTexture(
  tex: THREE.Texture,
  texW: number,
  texH: number,
  canvasW: number,
  canvasH: number,
) {
  const imageAspect = texW / texH;
  const canvasAspect = canvasW / canvasH;

  if (canvasAspect > imageAspect) {
    tex.repeat.set(1, imageAspect / canvasAspect);
    tex.offset.set(0, (1 - tex.repeat.y) / 2);
  } else {
    tex.repeat.set(canvasAspect / imageAspect, 1);
    tex.offset.set((1 - tex.repeat.x) / 2, 0);
  }
}

function createRoundedRectGeometry(
  w: number,
  h: number,
  r: number,
): THREE.ShapeGeometry {
  r = Math.min(r, w / 2, h / 2);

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

  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / w, pos.getY(i) / h);
  }
  uv.needsUpdate = true;

  return geo;
}

// ── Component ───────────────────────────────────────────────────────────────

export default function CanvasCompositor() {
  const config = usePlayerConfig();
  const { dispatch, videoRef } = usePlayerDispatch();
  const containerRef = useRef<HTMLDivElement>(null);

  // Three.js refs
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const bgMeshRef = useRef<THREE.Mesh | null>(null);
  const videoMeshRef = useRef<THREE.Mesh | null>(null);
  const bgTextureRef = useRef<THREE.Texture | null>(null);
  const videoTextureRef = useRef<THREE.VideoTexture | null>(null);

  // Track whether we need an extra render after pause (for final frame)
  const needsRenderRef = useRef(true);

  // ── Initialise scene, renderer, camera ──────────────────────────────────

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.OrthographicCamera(
      0,
      CANVAS_WIDTH,
      CANVAS_HEIGHT,
      0,
      0.1,
      10,
    );
    camera.position.z = 1;
    cameraRef.current = camera;

    // Background plane
    const bgGeo = new THREE.PlaneGeometry(CANVAS_WIDTH, CANVAS_HEIGHT);
    const bgMat = new THREE.MeshBasicMaterial({ color: 0x1a1a2e });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.position.set(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 0);
    scene.add(bgMesh);
    bgMeshRef.current = bgMesh;

    // Video plane (initially invisible)
    const vidGeo = new THREE.PlaneGeometry(1, 1);
    const vidMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const vidMesh = new THREE.Mesh(vidGeo, vidMat);
    vidMesh.position.z = 0.1;
    vidMesh.visible = false;
    scene.add(vidMesh);
    videoMeshRef.current = vidMesh;

    // Responsive sizing
    const resize = () => {
      const cW = container.clientWidth;
      const cH = container.clientHeight;
      const aspect = cW / cH;
      const targetAspect = CANVAS_WIDTH / CANVAS_HEIGHT;

      let w: number, h: number;
      if (aspect > targetAspect) {
        h = cH;
        w = h * targetAspect;
      } else {
        w = cW;
        h = w / targetAspect;
      }

      renderer.setSize(w, h);
      renderer.domElement.classList.add("rounded-xl", "shadow-lg");
      camera.left = 0;
      camera.right = CANVAS_WIDTH;
      camera.top = CANVAS_HEIGHT;
      camera.bottom = 0;
      camera.updateProjectionMatrix();
      needsRenderRef.current = true;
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
  }, []);

  // ── Load background texture ─────────────────────────────────────────────

  useEffect(() => {
    const mesh = bgMeshRef.current;
    if (!mesh || !config.backgroundUrl) return;

    const loader = new THREE.TextureLoader();
    loader.load(config.backgroundUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      applyCoverTexture(
        tex,
        tex.image.width,
        tex.image.height,
        CANVAS_WIDTH,
        CANVAS_HEIGHT,
      );

      bgTextureRef.current?.dispose();
      bgTextureRef.current = tex;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.map = tex;
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
      needsRenderRef.current = true;
    });

    return () => {
      bgTextureRef.current?.dispose();
      bgTextureRef.current = null;
    };
  }, [config.backgroundUrl]);

  // ── Create / sync hidden <video> element ────────────────────────────────

  useEffect(() => {
    if (!config.videoUrl) return;

    const video = document.createElement("video");
    video.src = config.videoUrl;
    video.crossOrigin = "anonymous";
    video.playsInline = true;
    video.preload = "auto";
    video.muted = false;
    video.volume = config.volume;
    video.loop = false;

    video.addEventListener("loadedmetadata", () => {
      dispatch({ type: "SET_DURATION", duration: video.duration });
      if (videoTextureRef.current) {
        applyCoverTexture(
          videoTextureRef.current,
          video.videoWidth,
          video.videoHeight,
          CANVAS_WIDTH,
          CANVAS_HEIGHT,
        );
      }
      needsRenderRef.current = true;
    });

    video.addEventListener("ended", () => {
      dispatch({ type: "PAUSE" });
    });

    videoRef.current = video;

    const tex = new THREE.VideoTexture(video);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    if (video.videoWidth && video.videoHeight) {
      applyCoverTexture(
        tex,
        video.videoWidth,
        video.videoHeight,
        CANVAS_WIDTH,
        CANVAS_HEIGHT,
      );
    }
    videoTextureRef.current?.dispose();
    videoTextureRef.current = tex;

    const mesh = videoMeshRef.current;
    if (mesh) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.map = tex;
      mat.color.set(0xffffff);
      mat.needsUpdate = true;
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
  }, [config.videoUrl, dispatch, videoRef]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Sync playback state → <video> ──────────────────────────────────────

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (config.isPlaying) {
      video.play().catch(() => {});
    } else {
      video.pause();
      needsRenderRef.current = true; // render one more frame after pause
    }
  }, [config.isPlaying, videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.playbackRate = config.speed;
  }, [config.speed, videoRef]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) video.volume = config.volume;
  }, [config.volume, videoRef]);

  // ── Update video plane geometry & rounding ─────────────────────────────

  useEffect(() => {
    const mesh = videoMeshRef.current;
    if (!mesh) return;

    const padding = config.videoPadding;
    const rounding = config.videoRounding;
    const pw = Math.max(1, CANVAS_WIDTH - 2 * padding);
    const ph = Math.max(1, CANVAS_HEIGHT - 2 * padding);

    mesh.geometry.dispose();
    mesh.geometry = createRoundedRectGeometry(pw, ph, rounding);
    mesh.scale.set(1, 1, 1);
    mesh.position.set(padding, padding, 0.1);
    needsRenderRef.current = true;
  }, [config.videoPadding, config.videoRounding]);

  // ── Render loop ─────────────────────────────────────────────────────────

  const renderFrame = useCallback(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;

    const video = videoRef.current;
    if (video && !video.paused) {
      // Throttled time sync happens inside the provider; just dispatch
      dispatch({ type: "SET_TIME", time: video.currentTime });
    }

    if (videoTextureRef.current) {
      videoTextureRef.current.needsUpdate = true;
    }

    renderer.render(scene, camera);
    needsRenderRef.current = false;
  }, [dispatch, videoRef]);

  // Run animation frame when playing OR when a one-shot render is needed
  const isPlaying = config.isPlaying;
  const shouldAnimate = isPlaying || needsRenderRef.current;
  useAnimationFrame(renderFrame, shouldAnimate);

  // Also do a single render when paused but needsRender is true
  useEffect(() => {
    if (!isPlaying && needsRenderRef.current) {
      renderFrame();
    }
  }, [
    isPlaying,
    renderFrame,
    config.videoPadding,
    config.videoRounding,
    config.backgroundUrl,
  ]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex items-center justify-center overflow-hidden"
    />
  );
}
