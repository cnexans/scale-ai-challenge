import { Html, KeyboardControls, PerformanceMonitor, PerspectiveCamera, PointMaterial, Segment, Segments, useKeyboardControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAsync } from "react-use";
import { BufferGeometry, Float32BufferAttribute, Matrix4, MeshBasicMaterial, PointsMaterial, Vector3 } from "three";
import type { Cuboid, DataPoint, Dataset } from "../types";

function fetchFrames(): Promise<Dataset[]> {
  const requests = new Array(50).fill(0)
    .map((_, i) => `frame_${String(i).padStart(2, '0')}.json`)
    .map(frame => fetch(`https://static.scale.com/uploads/pandaset-challenge/${frame}`))

  return Promise.all(requests)
    .then(responses => Promise.all(responses.map(response => response.json())))
    .then(frames => frames)
}

function PointCloud({ points }: { points: DataPoint[] }) {
  const geometryRef = useRef<BufferGeometry>(new BufferGeometry());

  useEffect(() => {
    if (!points || points.length === 0) return;

    const flat = new Float32Array(points.flat());
    if (geometryRef.current.getAttribute("position")?.count !== points.length) {
      geometryRef.current.setAttribute("position", new Float32BufferAttribute(flat, 3));
    } else {
      // Actualizamos el buffer sin realocar
      const attr = geometryRef.current.getAttribute("position");
      attr.array.set(flat);
      attr.needsUpdate = true;
    }

    geometryRef.current.computeBoundingSphere();
  }, [points]);

  const pointMaterial = useMemo(() => {
    const material = new PointsMaterial({
      color: "white",
      size: 0.07,
      sizeAttenuation: true
    });

    return material;
  }, []);

  if (!points || points.length === 0) return null;

  return (
    <points geometry={geometryRef.current} frustumCulled={false} material={pointMaterial} />
  );
}

function getCuboidVertices(cuboid: Cuboid): Vector3[] {
  const cx = cuboid["position.x"];
  const cy = cuboid["position.y"];
  const cz = cuboid["position.z"];

  const dx = cuboid["dimensions.x"] / 2;
  const dy = cuboid["dimensions.y"] / 2;
  const dz = cuboid["dimensions.z"] / 2;

  const yaw = cuboid.yaw;

  const corners = [
    new Vector3(-dx, -dy, -dz),
    new Vector3(dx, -dy, -dz),
    new Vector3(dx, -dy, dz),
    new Vector3(-dx, -dy, dz),
    new Vector3(-dx, dy, -dz),
    new Vector3(dx, dy, -dz),
    new Vector3(dx, dy, dz),
    new Vector3(-dx, dy, dz),
  ];

  const rotationMatrix = new Matrix4().makeRotationZ(yaw);
  corners.forEach((v) => v.applyMatrix4(rotationMatrix).add(new Vector3(cx, cy, cz)));

  return corners;
}

export function CuboidTag({ cuboid }: { cuboid: Cuboid }) {
  const cuboidVertices = useMemo(() => getCuboidVertices(cuboid), [cuboid]);

  const edges = useMemo(() => [
    [0, 1], [1, 2], [2, 3], [3, 0], // Base
    [4, 5], [5, 6], [6, 7], [7, 4], // Top
    [0, 4], [1, 5], [2, 6], [3, 7], // Verticals
  ], [cuboid]);

  const geometry = useMemo(() => {
    const geometry = new BufferGeometry();
    return geometry;
  }, [])

  // Front rectangle
  const frontGeometry = useMemo(() => {
    const frontFace = [4, 7, 5, 6];
    const vertices = frontFace.flatMap(index => cuboidVertices[index].toArray())
    const indices = [0, 1, 2, 1, 2, 3];
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }, [cuboid]);

  const frontMaterial = useMemo(() => {
    const material = new MeshBasicMaterial({ color: "#87CEEB", transparent: true, opacity: 0.5, side: 2 })
    return material;
  }, [])

  return (
    <>
      <mesh geometry={frontGeometry} material={frontMaterial} />

      <Segments>
        {edges.map(([start, end], i) => (
          <Segment key={i} start={cuboidVertices[start]} end={cuboidVertices[end]} color="#0033AA" />
        ))}
      </Segments>
    </>
  );
}

export function KeyboardCameraControls() {
  const [, get] = useKeyboardControls()
  useFrame(({ camera }) => {
    const {
      forward, backward, left, right,
      up, down,
      rotateLeft, rotateRight,
      rotateUp, rotateDown,
    } = get();
    const moveSpeed = 0.5;
    const rotSpeed = 0.02;

    // Movimiento relativo a la orientación de la cámara
    if (forward) camera.translateY(moveSpeed);
    if (backward) camera.translateY(-moveSpeed);
    if (left) camera.translateX(-moveSpeed);
    if (right) camera.translateX(moveSpeed);
    if (up) camera.translateZ(-moveSpeed);
    if (down) camera.translateZ(moveSpeed);

    // Rotación segura en ejes locales
    const zAxis = new Vector3(0, 0, 1); // roll
    if (rotateLeft) camera.rotateOnWorldAxis(zAxis, rotSpeed);
    if (rotateRight) camera.rotateOnWorldAxis(zAxis, -rotSpeed);
    if (rotateUp) camera.rotateX(rotSpeed);
    if (rotateDown) camera.rotateX(-rotSpeed);

    camera.updateMatrixWorld();
  });
  return null
}

function SceneControls({ onChange, frames, frameCount, currentFrame, onPlay, onStop, playing }: { onChange: (frame: number) => void, frames: number[], frameCount: number, currentFrame: number, onPlay: () => void, onStop: () => void, playing: boolean }) {
  const { camera } = useThree()
  const position = new Vector3(camera.position.x, camera.position.y, camera.position.z);

  const onPress = function ({
    forward, backward, left, right,
    up, down,
    rotateLeft, rotateRight,
    rotateUp, rotateDown,
  }: {
    forward?: boolean | undefined | null;
    backward?: boolean | undefined | null;
    left?: boolean | undefined | null;
    right?: boolean | undefined | null;
    up?: boolean | undefined | null;
    down?: boolean | undefined | null;
    rotateLeft?: boolean | undefined | null;
    rotateRight?: boolean | undefined | null;
    rotateUp?: boolean | undefined | null;
    rotateDown?: boolean | undefined | null;
  }) {
    const moveSpeed = 0.5;
    const rotSpeed = 0.02;

    // Movimiento relativo a la orientación de la cámara
    if (forward) camera.translateY(moveSpeed);
    if (backward) camera.translateY(-moveSpeed);
    if (left) camera.translateX(-moveSpeed);
    if (right) camera.translateX(moveSpeed);
    if (up) camera.translateZ(-moveSpeed);
    if (down) camera.translateZ(moveSpeed);

    // Rotación segura en ejes locales
    const zAxis = new Vector3(0, 0, 1); // roll
    if (rotateLeft) camera.rotateOnWorldAxis(zAxis, rotSpeed);
    if (rotateRight) camera.rotateOnWorldAxis(zAxis, -rotSpeed);
    if (rotateUp) camera.rotateX(rotSpeed);
    if (rotateDown) camera.rotateX(-rotSpeed);

    camera.updateMatrixWorld();
  }

  return (
    <Html position={position} transform={false}>
      <div className="controls">
        <div className="controls__moving">
          <button onClick={() => onPress({ forward: true })}>Q</button>
          <button onClick={() => onPress({ up: true })}>W</button>
          <button onClick={() => onPress({ backward: true })}>E</button>
          <button onClick={() => onPress({ left: true })}>A</button>
          <button onClick={() => onPress({ down: true })}>S</button>
          <button onClick={() => onPress({ right: true })}>D</button>
        </div>

        <div className="controls__frame">
          {!playing && <button onClick={onPlay}>Play</button>}
          {playing && <button onClick={onStop}>Stop</button>}
          <div className="controls__frame__indicator">
            {currentFrame + 1}/{frameCount}
          </div>
          <div className="controls__frame__input">
            <input type="range" min={1} max={frameCount} value={currentFrame + 1} onChange={(e) => onChange(Number(e.target.value) - 1)} />
          </div>
        </div>

        <div className="controls__rotating">
          <div>
            <button onClick={() => onPress({ rotateUp: true })}>↑</button>
          </div>
          <div>
            <button onClick={() => onPress({ rotateLeft: true })}>←</button>
            <button onClick={() => onPress({ rotateDown: true })}>↓</button>
            <button onClick={() => onPress({ rotateRight: true })}>→</button>
          </div>
        </div>
      </div>
    </Html>
  );
}

function LoadingState() {
  const { camera } = useThree()
  const position = new Vector3(camera.position.x, camera.position.y, camera.position.z);
  return (
    <Html position={position}>
      <div className="loading">
        Loading...
      </div>
    </Html>
  )
}

const FRAME_INTERVAL_MS = 100;

export default function Home() {
  const { value, loading, error } = useAsync(fetchFrames);
  const [playing, setPlaying] = useState(false);
  const [currentFrame, setCurrentFrame] = useState(0);
  const requestRef = useRef<number | undefined>(undefined);
  const lastTimestampRef = useRef<number | undefined>(undefined);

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


  const onChangeCurrentFrame = (frame: number) => {
    if (playing) {
      return;
    }

    setCurrentFrame(frame);
  }

  if (error) return <div>Error: {error.message}</div>

  return (
    <main className="container">
      <KeyboardControls
        map={[
          { name: "forward", keys: ["q", "Q"] },
          { name: "backward", keys: ["e", "E"] },
          { name: "up", keys: ["w", "W"] },
          { name: "down", keys: ["s", "S"] },
          { name: "left", keys: ["a", "A"] },
          { name: "right", keys: ["d", "D"] },
          { name: "rotateLeft", keys: ["ArrowLeft"] },
          { name: "rotateRight", keys: ["ArrowRight"] },
          { name: "rotateUp", keys: ["ArrowUp"] },
          { name: "rotateDown", keys: ["ArrowDown"] },
        ]}>
        <Canvas>
          <PerspectiveCamera makeDefault position={[0, -37, 30]} fov={75} far={150} rotation={[1.26, 0, 0]} />
          <SceneControls onChange={onChangeCurrentFrame} currentFrame={currentFrame} frames={value?.map(d => d.frame_id)!} frameCount={value?.length!} onPlay={() => setPlaying(true)} onStop={() => setPlaying(false)} playing={playing} />
          <ambientLight intensity={0.3} />
          <pointLight position={[10, 10, 10]} />
          {loading && <LoadingState />}
          {value?.[currentFrame]?.points && <PointCloud points={value?.[currentFrame].points} />}
          {value?.[currentFrame]?.cuboids.map(cuboid => <CuboidTag key={cuboid.uuid} cuboid={cuboid} />)}
          <KeyboardCameraControls />
          <PerformanceMonitor flipflops={3} />
        </Canvas>
      </KeyboardControls>
    </main>
  )
}