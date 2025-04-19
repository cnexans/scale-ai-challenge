import React from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useAsync, useKey } from "react-use";
import { Points, Text, PerspectiveCamera, CameraControls, KeyboardControls, useKeyboardControls } from "@react-three/drei";
import { StaticReadUsage, Vector3 } from "three";
import { Dataset } from "../types";

function fetchFrames(): Promise<Dataset[]> {
  const requests = new Array(50).fill(0)
    .map((_, i) => `frame_${String(i).padStart(2, '0')}.json`)
    .map(frame => fetch(`https://static.scale.com/uploads/pandaset-challenge/${frame}`))

  return Promise.all(requests)
    .then(responses => Promise.all(responses.map(response => response.json())))
    .then(frames => frames)
}

function PointCloud({ points }: { points: number[][] }) {
  const positionArray = new Float32Array(points.flat());
  return (
    <Points positions={positionArray}>
      <pointsMaterial size={0.1} color="white" />
    </Points>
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


export default function Home() {
  const { value, loading, error } = useAsync(fetchFrames)
  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error.message}</div>

  return (
    <main style={{ height: "100vh", width: "100vw", background: "black" }}>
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
          <PerspectiveCamera makeDefault position={[0, -37, 30]} fov={50} rotation={[1.26, 0, 0]} />
          <ambientLight intensity={0.3} />
          <pointLight position={[10, 10, 10]} />
          <PointCloud points={value?.[0].points!} />
          <axesHelper args={[5]} />
          <KeyboardCameraControls />
        </Canvas>
      </KeyboardControls>
    </main>
  )
}