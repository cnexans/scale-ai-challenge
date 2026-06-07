import React from "react";
import { Html, KeyboardControls, PerspectiveCamera } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef, useState } from "react";
import { Vector3 } from "three";
import { CuboidTag } from "../components/CuboidTag";
import { PointCloud } from "../components/PointCloud";
import {
  keyboardControlsMapping,
  SceneControls,
} from "../components/SceneControls";
import type { Dataset } from "../types";

const minimumFrames = 10;
const frameCount = 50;

function useProgressiveFrameLoader(): {
  frames: (Dataset | undefined)[];
  loading: boolean;
  error: Error | null;
} {
  const [frames, setFrames] = useState<(Dataset | undefined)[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const temp: (Dataset | undefined)[] = Array(frameCount).fill(undefined);
    let ready = 0;

    const loadFrame = async (i: number) => {
      try {
        // Frames are vendored under static/data/frames so the demo runs
        // offline, without depending on Scale AI's external domain.
        // Original source (kept as reference / fallback):
        // `https://static.scale.com/uploads/pandaset-challenge/frame_${String(i).padStart(2, "0")}.json`
        const res = await fetch(
          `data/frames/frame_${String(i).padStart(2, "0")}.json`,
        );
        const json = await res.json();
        temp[i] = json;
        ready++;

        if (ready === minimumFrames) {
          setFrames([...temp]);
          setLoading(false);
        } else if (ready > minimumFrames) {
          setFrames([...temp]);
        }
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Unknown error"));
      }
    };

    for (let i = 0; i < frameCount; i++) {
      loadFrame(i);
    }
  }, []);

  return { frames, loading, error };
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
  const { frames, loading, error } = useProgressiveFrameLoader();
  const [playing, setPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const requestRef = useRef<number | undefined>(undefined);
  const lastTimestampRef = useRef<number | undefined>(undefined);
  const containerRef = useRef<HTMLCanvasElement>(null);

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

  const onChangeCurrentFrame = useCallback(
    (frame: number) => {
      setCurrentFrame(frame);
    },
    [setCurrentFrame],
  );

  if (error) return <div>Error: {error.message}</div>;

  const onPlay = useCallback(() => setPlaying(true), [setPlaying]);
  const onStop = useCallback(() => setPlaying(false), [setPlaying]);
  const togglePlay = useCallback(
    () => setPlaying((prev) => !prev),
    [setPlaying],
  );

  const showLoading = loading || !frames[currentFrame];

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
            frameCount={frameCount}
            onPlay={onPlay}
            onStop={onStop}
            togglePlay={togglePlay}
            playing={playing}
            containerRef={containerRef}
            loading={loading}
          />
          <ambientLight intensity={0.3} />
          <pointLight position={[10, 10, 10]} />
          {showLoading && <LoadingState />}
          {frames[currentFrame]?.points && (
            <PointCloud points={frames[currentFrame].points} />
          )}
          {frames[currentFrame]?.cuboids.map((cuboid) => (
            <CuboidTag key={cuboid.uuid} cuboid={cuboid} />
          ))}
        </Canvas>
      </KeyboardControls>
    </main>
  );
}
