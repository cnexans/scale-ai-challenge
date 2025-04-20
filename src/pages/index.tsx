import React, { useMemo } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { useAsync, useKey } from "react-use";
import { Points, Text, PerspectiveCamera, CameraControls, KeyboardControls, useKeyboardControls, Segments, Segment, Point } from "@react-three/drei";
import { StaticReadUsage, Vector3, Matrix4, Float32BufferAttribute, BufferGeometry, Color } from "three";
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
  const positionArray = useMemo(() => new Float32Array(points.flat()), [points]);
  return (
    <Points positions={positionArray}>
      <pointsMaterial size={0.07} color="white" />
    </Points>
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

  // Front rectangle
  const frontGeometry = useMemo(() => {
    const frontFace = [4, 7, 5, 6];
    const geometry = new BufferGeometry();
    const vertices = frontFace.flatMap(index => cuboidVertices[index].toArray())
    const indices = [0, 1, 2, 1, 2, 3];
    geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }, [cuboid]);

  return (
    <>
      <mesh geometry={frontGeometry}>
        <meshBasicMaterial color="#87CEEB" transparent opacity={0.5} side={2} />
      </mesh>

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
          <PerspectiveCamera makeDefault position={[0, -37, 30]} fov={75} far={75} rotation={[1.26, 0, 0]} />
          <ambientLight intensity={0.3} />
          <pointLight position={[10, 10, 10]} />
          <PointCloud points={value?.[0].points!} />
          {value?.[0].cuboids.map(cuboid => <CuboidTag key={cuboid.uuid} cuboid={cuboid} />)}
          <axesHelper args={[5]} />
          <KeyboardCameraControls />
        </Canvas>
      </KeyboardControls>
    </main>
  )
}