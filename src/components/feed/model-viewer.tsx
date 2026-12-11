
'use client';

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stage, useGLTF } from '@react-three/drei';

interface ModelViewerProps {
  url: string;
}

function Model({ url }: { url: string }) {
  // Preloading is deferred to Suspense fallback for better App Router compatibility
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

export default function ModelViewer({ url }: ModelViewerProps) {
  // Do not render the Canvas if the URL is not provided.
  if (!url) {
    return (
      <div className="w-full aspect-square bg-muted/50 rounded-t-lg flex items-center justify-center">
        <p className="text-muted-foreground text-sm">3D Model not available</p>
      </div>
    );
  }

  return (
    <div className="w-full aspect-square bg-muted/50 rounded-t-lg">
      <Canvas camera={{ fov: 35, zoom: 1, near: 1, far: 1000 }}>
        <Suspense
          fallback={
             <Stage preset="rembrandt" intensity={0.6}>
              <mesh>
                <boxGeometry />
                <meshStandardMaterial color="gray" wireframe />
              </mesh>
             </Stage>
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
