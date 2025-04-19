import React from "react";
import { Canvas } from "@react-three/fiber"
export default function Home() {
  return (
    <main>
      <Canvas>
        <pointLight position={[10, 10, 10]} />
        <mesh>
          <sphereGeometry />
          <meshStandardMaterial color="hotpink" />
        </mesh>
      </Canvas>
    </main>
  )
}