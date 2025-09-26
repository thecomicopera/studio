
'use client';

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage } from '@react-three/drei';
import { useGLTF } from '@react-three/drei';

interface ModelViewerProps {
  url: string;
}

function Model({ url }: { url: string }) {
  // useGLTF.preload(url); // This line causes issues in Next.js app router, omitting for now.
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

export default function ModelViewer({ url }: ModelViewerProps) {
  return (
    <div className="w-full aspect-square bg-muted/50 rounded-t-lg">
      <Canvas camera={{ fov: 35, zoom: 1, near: 1, far: 1000 }}>
        <Suspense
          fallback={
            <mesh>
              <boxGeometry />
              <meshStandardMaterial color="gray" />
            </mesh>
          }
        >
          <Stage environment="city" intensity={0.6}>
            <Model url={url} />
          </Stage>
        </Suspense>
        <OrbitControls
          autoRotate
          autoRotateSpeed={0.5}
          enableZoom={true}
          enablePan={false}
          minPolarAngle={Math.PI / 3}
          maxPolarAngle={Math.PI / 3}
        />
      </Canvas>
    </div>
  );
}
