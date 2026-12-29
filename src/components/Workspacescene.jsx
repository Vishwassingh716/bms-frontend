
import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Center } from '@react-three/drei';
import Workspace from '../models/workspace';

function AnimatedWorkspace() {
  const ref = useRef();

  useFrame((state) => {
    if (ref.current) {
      // Gentle side-to-side movement
      ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.3) * 0.3;

      // Subtle floating effect
      ref.current.position.y =
        Math.sin(state.clock.elapsedTime * 1.2) * 0.08;
    }
  });

  return (
    <group ref={ref}>
      <Center>
        <Workspace />
      </Center>
    </group>
  );
}
export default function WorkspaceScene() {
  return (
    <div className="h-full w-400">
      <Canvas
        camera={{
          position: [5, 4, 36],
          fov: 45,
          near: 0.1,
          far: 2000,
        }}
      >
        {/* <color attach="background" args={['#FFFBEB']} /> */}

        <ambientLight intensity={1.8} />
        <directionalLight
          position={[10, 15, 10]}
          intensity={2}
        />

        <Suspense fallback={null}>
          <AnimatedWorkspace />
        </Suspense>

        <OrbitControls
          enablePan={false}
          enableZoom={true}
          enableRotate={true}
        />
      </Canvas>
    </div>
  );
}
