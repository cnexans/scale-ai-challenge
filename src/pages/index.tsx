import {
  Html,
  KeyboardControls,
  PerformanceMonitor,
  PerspectiveCamera,
  useKeyboardControls,
} from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAsync } from "react-use";
import { Vector3 } from "three";
import { CuboidTag } from "../components/CuboidTag";
import { PointCloud } from "../components/PointCloud";
import {
  KeyboardCameraControls,
  keyboardControlsMapping,
  SceneControls,
} from "../components/SceneControls";
import type { Dataset } from "../types";

function fetchFrames(): Promise<Dataset[]> {
  const requests = new Array(50)
    .fill(0)
    .map((_, i) => `frame_${String(i).padStart(2, "0")}.json`)
    .map((frame) =>
      fetch(`https://static.scale.com/uploads/pandaset-challenge/${frame}`),
    );

  return Promise.all(requests)
    .then((responses) =>
      Promise.all(responses.map((response) => response.json())),
    )
    .then((frames) => frames);
}

function LoadingState() {
  const { camera } = useThree();
  const position = new Vector3(
    camera.position.x,
    camera.position.y,
    camera.position.z,
  );
  return (
    <Html position={position}>
      <div className="loading">Loading...</div>
    </Html>
  );
}

const FRAME_INTERVAL_MS = 100;

export default function Home() {
  const { value, loading, error } = useAsync(fetchFrames);
  const [playing, setPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const requestRef = useRef<number | undefined>(undefined);
  const lastTimestampRef = useRef<number | undefined>(undefined);
  const containerRef = useRef<HTMLCanvasElement>(null);
  const frameCount = value?.length || 0;

  const advanceFrame = () => {
    setCurrentFrame((prev) => (prev + 1) % frameCount);
  };

  const animate = (timestamp: number) => {
    if (!lastTimestampRef.current) lastTimestampRef.current = timestamp;
    const delta = timestamp - lastTimestampRef.current;

    if (delta >= FRAME_INTERVAL_MS) {
      advanceFrame();
      lastTimestampRef.current = timestamp;
    }

    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    if (playing) {
      requestRef.current = requestAnimationFrame(animate);
    } else {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      requestRef.current = undefined;
      lastTimestampRef.current = undefined;
    }

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [playing]);

  const onChangeCurrentFrame = useCallback((frame: number) => {
    setCurrentFrame(frame);
  }, [setCurrentFrame]);

  if (error) return <div>Error: {error.message}</div>;

  return (
    <main className="container" ref={containerRef}>
      <KeyboardControls map={keyboardControlsMapping}>
        <Canvas>
          <PerspectiveCamera
            makeDefault
            position={[0, -37, 30]}
            fov={75}
            far={150}
            rotation={[1.26, 0, 0]}
          />
          <SceneControls
            onChange={onChangeCurrentFrame}
            currentFrame={currentFrame}
            frames={value?.map((d) => d.frame_id)!}
            frameCount={value?.length!}
            onPlay={() => setPlaying(true)}
            onStop={() => setPlaying(false)}
            playing={playing}
            containerRef={containerRef}
          />
          <ambientLight intensity={0.3} />
          <pointLight position={[10, 10, 10]} />
          {loading && <LoadingState />}
          {value?.[currentFrame]?.points && (
            <PointCloud points={value?.[currentFrame].points} />
          )}
          {value?.[currentFrame]?.cuboids.map((cuboid) => (
            <CuboidTag key={cuboid.uuid} cuboid={cuboid} />
          ))}
          <KeyboardCameraControls />
          <PerformanceMonitor flipflops={3} />
        </Canvas>
      </KeyboardControls>
    </main>
  );
}
