import React, { useRef, useState, useEffect } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import {
  MeshTransmissionMaterial,
  Float,
  Environment,
  ContactShadows,
  PerspectiveCamera,
} from '@react-three/drei'
import { EffectComposer, Bloom, Noise } from '@react-three/postprocessing'
import * as THREE from 'three'
import gsap from 'gsap'

// 1. Background Spheres
function BackgroundSpheres({ isLight }) {
  return (
    <>
      <Float speed={1} rotationIntensity={0.5} floatIntensity={1}>
        <mesh position={[-4, 2, -10]}>
          <sphereGeometry args={[2, 64, 64]} />
          <meshBasicMaterial color={isLight ? "#ffafcc" : "#ff7eb9"} />
        </mesh>
      </Float>
      <Float speed={1.5} rotationIntensity={1} floatIntensity={2}>
        <mesh position={[4, -2, -8]}>
          <sphereGeometry args={[1.5, 64, 64]} />
          <meshBasicMaterial color={isLight ? "#a2d2ff" : "#7afcff"} />
        </mesh>
      </Float>
      <Float speed={2} rotationIntensity={0.8} floatIntensity={1.5}>
        <mesh position={[0, -4, -12]}>
          <sphereGeometry args={[2.5, 64, 64]} />
          <meshBasicMaterial color="#ffd700" />
        </mesh>
      </Float>
    </>
  )
}

// 2. Main Glass Object (Inside Canvas)
function SceneObject({ btnHovered, isLight }) {
  const meshRef = useRef()
  const materialRef = useRef()

  useFrame((state, delta) => {
    const { x, y } = state.mouse
    meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, y * 0.5, 0.1)
    meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, x * 0.5, 0.1)

    const speed = btnHovered ? 2 : 0.5
    meshRef.current.rotation.z += delta * speed

    const targetColor = btnHovered
      ? new THREE.Color("#ffd700")
      : (isLight ? new THREE.Color("#111111") : new THREE.Color("#ffffff"))

    materialRef.current.color.lerp(targetColor, 0.1)
  })

  const handleClick = () => {
    gsap.fromTo(meshRef.current.scale,
      { x: 1, y: 1, z: 1 },
      { x: 1.1, y: 1.1, z: 1.1, duration: 0.3, ease: "elastic.out(1, 0.3)", yoyo: true, repeat: 1 }
    )

    if (materialRef.current) {
      gsap.to(materialRef.current, {
        distortion: 2,
        duration: 0.2,
        onComplete: () => {
          gsap.to(materialRef.current, { distortion: 0.5, duration: 1, ease: "power2.out" })
        }
      })
    }
  }

  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={2}>
      <mesh ref={meshRef} onClick={handleClick}>
        <torusKnotGeometry args={[1, 0.35, 256, 32]} />
        <MeshTransmissionMaterial
          ref={materialRef}
          backside
          samples={16}
          thickness={1.5}
          chromaticAberration={0.5}
          anisotropy={0.3}
          distortion={0.5}
          distortionScale={0.5}
          temporalDistortion={0.1}
          transmission={1}
          roughness={0.1}
          ior={1.5}
        />
      </mesh>
    </Float>
  )
}

// 3. HTML Overlay (Outside Canvas)
function Overlay({ isLight, setIsLight, setBtnHovered }) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const handleMouseMove = (e) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1
      const y = -(e.clientY / window.innerHeight) * 2 + 1
      setMousePos({ x: x * 20, y: y * 20 })
    }
    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  return (
    <div className="overlay" data-theme={isLight ? 'light' : 'dark'}>
      <div className="top-menu">
        <div style={{ fontWeight: 800, letterSpacing: '0.1em' }}>GLASS.LAB</div>
        <div className="nav-links">
          <span>PROJECTS</span>
          <span>ABOUT</span>
          <button onClick={() => setIsLight(!isLight)} className="theme-toggle">
            {isLight ? 'DARK' : 'LIGHT'} MODE
          </button>
        </div>
      </div>

      <div className="center-title" style={{
        transform: `translate(calc(-50% + ${-mousePos.x}px), calc(-50% + ${-mousePos.y}px))`
      }}>
        <h1 className="main-title">TRANSLUCENT</h1>
      </div>

      <div className="bottom-ui">
        <div className="description">
          HIGH-END 3D TRANSMISSION MATERIAL EXPERIENCE BUILT WITH R3F & GSAP
        </div>
        <button
          className="connect-btn"
          onMouseEnter={() => setBtnHovered(true)}
          onMouseLeave={() => setBtnHovered(false)}
        >
          CONNECT WALLET
        </button>
      </div>
    </div>
  )
}

// 4. Custom Trailing Cursor (Outside Canvas)
function CustomCursor() {
  const cursorRef = useRef()

  useEffect(() => {
    const cursor = cursorRef.current
    if (!cursor) return

    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    const mouse = { x: pos.x, y: pos.y }

    const handleMouseMove = (e) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
    }

    const update = () => {
      const dt = 1.0 - Math.pow(1.0 - 0.15, gsap.ticker.deltaRatio())
      pos.x += (mouse.x - pos.x) * dt
      pos.y += (mouse.y - pos.y) * dt

      cursor.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%)`
    }

    window.addEventListener('mousemove', handleMouseMove)
    gsap.ticker.add(update)

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      gsap.ticker.remove(update)
    }
  }, [])

  return <div ref={cursorRef} className="custom-cursor" />
}

// 5. Loading Screen
function LoadingScreen({ ready }) {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100%',
      height: '100%',
      background: '#070707',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 9999999,
      transition: 'opacity 1s ease-in-out',
      pointerEvents: ready ? 'none' : 'auto',
      opacity: ready ? 0 : 1
    }}>
      <div style={{
        color: 'white',
        fontFamily: '"Outfit", sans-serif',
        fontSize: '1rem',
        letterSpacing: '0.4em',
        opacity: 0.8,
        animation: 'pulse 2s infinite'
      }}>
        LOADING...
      </div>
      <style>{`
        @keyframes pulse {
          0% { opacity: 0.4; }
          50% { opacity: 1; }
          100% { opacity: 0.4; }
        }
      `}</style>
    </div>
  )
}

// 6. Main Page Component
export default function GlassScene() {
  const [isLight, setIsLight] = useState(false)
  const [btnHovered, setBtnHovered] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // Ждем полной инициализации ассетов
    const timer = setTimeout(() => setReady(true), 1500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div
      className="main-container"
      data-theme={isLight ? 'light' : 'dark'}
      style={{
        width: '100vw',
        height: '100vh',
        background: isLight ? '#f4f4f4' : '#070707',
        position: 'relative',
        overflow: 'hidden',
        transition: 'background 0.8s ease-in-out',
        cursor: 'none'
      }}
    >
      <LoadingScreen ready={ready} />
      <CustomCursor />
      <Overlay isLight={isLight} setIsLight={setIsLight} setBtnHovered={setBtnHovered} />

      <Canvas shadows dpr={[1, 2]} style={{ pointerEvents: 'none' }}>
        <PerspectiveCamera makeDefault position={[0, 0, 5]} fov={50} />

        <ambientLight intensity={isLight ? 0.8 : 0.5} />
        <spotLight position={[10, 10, 10]} angle={0.15} penumbra={1} intensity={isLight ? 3 : 2} castShadow />

        <SceneObject btnHovered={btnHovered} isLight={isLight} />
        <BackgroundSpheres isLight={isLight} />

        <React.Suspense fallback={null}>
          <Environment preset={isLight ? "warehouse" : "studio"} />
        </React.Suspense>

        <ContactShadows position={[0, -2.5, 0]} opacity={isLight ? 0.15 : 0.3} scale={12} blur={2.5} far={5} />

        <EffectComposer>
          <Bloom luminanceThreshold={1.5} mipmapBlur intensity={isLight ? 0.1 : 0.2} radius={0.4} />
          <Noise opacity={0.05} />
        </EffectComposer>
      </Canvas>
    </div>
  )
}
