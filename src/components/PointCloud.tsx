import { DataPoint } from "../types";
import { useRef, useEffect, useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute, PointsMaterial } from "three";

export function PointCloud({ points }: { points: DataPoint[] }) {
  const geometryRef = useRef<BufferGeometry>(new BufferGeometry());

  useEffect(() => {
    if (!points || points.length === 0) return;

    const flat = new Float32Array(points.flat());
    if (geometryRef.current.getAttribute("position")?.count !== points.length) {
      geometryRef.current.setAttribute(
        "position",
        new Float32BufferAttribute(flat, 3),
      );
    } else {
      // Update without reallocating a new object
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
      sizeAttenuation: true,
    });

    return material;
  }, []);

  if (!points || points.length === 0) return null;

  return (
    <points
      geometry={geometryRef.current}
      frustumCulled={false}
      material={pointMaterial}
    />
  );
}
