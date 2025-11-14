'use client';

import { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';

export default function Game() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const [hasWon, setHasWon] = useState(false);
  const pogoRef = useRef<{ body: Matter.Body; stick: Matter.Body } | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const Engine = Matter.Engine;
    const Render = Matter.Render;
    const Runner = Matter.Runner;
    const Bodies = Matter.Bodies;
    const Composite = Matter.Composite;
    const Body = Matter.Body;
    const Events = Matter.Events;
    const Constraint = Matter.Constraint;

    const engine = Engine.create({
      gravity: { x: 0, y: 1 }
    });
    engineRef.current = engine;

    const render = Render.create({
      element: canvasRef.current,
      engine: engine,
      options: {
        width: window.innerWidth,
        height: window.innerHeight,
        wireframes: false,
        background: '#87CEEB'
      }
    });

    // Ground
    const ground = Bodies.rectangle(window.innerWidth / 2, window.innerHeight - 20, window.innerWidth, 40, {
      isStatic: true,
      render: { fillStyle: '#8B4513' }
    });

    // Platform 1
    const platform1 = Bodies.rectangle(300, window.innerHeight - 150, 200, 20, {
      isStatic: true,
      render: { fillStyle: '#654321' }
    });

    // Platform 2
    const platform2 = Bodies.rectangle(600, window.innerHeight - 280, 200, 20, {
      isStatic: true,
      render: { fillStyle: '#654321' }
    });

    // Platform 3 (with spikes)
    const platform3 = Bodies.rectangle(900, window.innerHeight - 180, 200, 20, {
      isStatic: true,
      render: { fillStyle: '#654321' }
    });

    // Deadly spikes
    const spike1 = Bodies.polygon(850, window.innerHeight - 190, 3, 15, {
      isStatic: true,
      render: { fillStyle: '#FF0000' },
      label: 'spike'
    });

    const spike2 = Bodies.polygon(900, window.innerHeight - 190, 3, 15, {
      isStatic: true,
      render: { fillStyle: '#FF0000' },
      label: 'spike'
    });

    const spike3 = Bodies.polygon(950, window.innerHeight - 190, 3, 15, {
      isStatic: true,
      render: { fillStyle: '#FF0000' },
      label: 'spike'
    });

    // Ramp
    const ramp = Bodies.rectangle(1200, window.innerHeight - 100, 300, 20, {
      isStatic: true,
      angle: -0.3,
      render: { fillStyle: '#654321' }
    });

    // Goal flag
    const goalPole = Bodies.rectangle(1500, window.innerHeight - 150, 10, 200, {
      isStatic: true,
      render: { fillStyle: '#000000' },
      label: 'goal'
    });

    const goalFlag = Bodies.rectangle(1540, window.innerHeight - 220, 80, 60, {
      isStatic: true,
      render: { fillStyle: '#00FF00' },
      label: 'goal'
    });

    // Pogo Stickman - head (circle)
    const head = Bodies.circle(100, window.innerHeight - 200, 20, {
      density: 0.001,
      restitution: 0.3,
      friction: 0.5,
      render: { fillStyle: '#FFD700' },
      label: 'head'
    });

    // Body (rectangle)
    const body = Bodies.rectangle(100, window.innerHeight - 160, 15, 50, {
      density: 0.001,
      restitution: 0.3,
      friction: 0.5,
      render: { fillStyle: '#FFD700' }
    });

    // Pogo stick
    const stick = Bodies.rectangle(100, window.innerHeight - 100, 8, 80, {
      density: 0.002,
      restitution: 0.8,
      friction: 0.8,
      render: { fillStyle: '#C0C0C0' }
    });

    // Spring at bottom of stick
    const spring = Bodies.circle(100, window.innerHeight - 55, 12, {
      density: 0.002,
      restitution: 1.2,
      friction: 1.0,
      render: { fillStyle: '#FF1493' },
      label: 'spring'
    });

    // Connect body parts with constraints
    const headToBody = Constraint.create({
      bodyA: head,
      bodyB: body,
      pointA: { x: 0, y: 15 },
      pointB: { x: 0, y: -25 },
      stiffness: 0.6,
      length: 0
    });

    const bodyToStick = Constraint.create({
      bodyA: body,
      bodyB: stick,
      pointA: { x: 0, y: 20 },
      pointB: { x: 0, y: -30 },
      stiffness: 0.5,
      length: 0
    });

    const stickToSpring = Constraint.create({
      bodyA: stick,
      bodyB: spring,
      pointA: { x: 0, y: 40 },
      pointB: { x: 0, y: 0 },
      stiffness: 0.9,
      length: 0
    });

    pogoRef.current = { body: body, stick: stick };

    Composite.add(engine.world, [
      ground, platform1, platform2, platform3, ramp,
      spike1, spike2, spike3,
      goalPole, goalFlag,
      head, body, stick, spring,
      headToBody, bodyToStick, stickToSpring
    ]);

    // Collision detection
    Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;

        // Check if hit spike
        if ((bodyA.label === 'spike' || bodyB.label === 'spike') &&
            (bodyA.label === 'head' || bodyB.label === 'head' ||
             bodyA.label === 'spring' || bodyB.label === 'spring')) {
          setIsGameOver(true);
        }

        // Check if reached goal
        if ((bodyA.label === 'goal' || bodyB.label === 'goal') &&
            (bodyA.label === 'head' || bodyB.label === 'head')) {
          setHasWon(true);
        }
      });
    });

    // Keyboard controls
    const keys: { [key: string]: boolean } = {};

    const handleKeyDown = (e: KeyboardEvent) => {
      keys[e.key] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.key] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Game loop for controls
    Events.on(engine, 'beforeUpdate', () => {
      if (pogoRef.current) {
        const forceAmount = 0.0008;
        const tiltAmount = 0.002;

        // Tilt forward/backward
        if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
          Body.setAngularVelocity(pogoRef.current.stick, -0.05);
          Body.setAngularVelocity(pogoRef.current.body, -0.03);
        }
        if (keys['ArrowRight'] || keys['d'] || keys['D']) {
          Body.setAngularVelocity(pogoRef.current.stick, 0.05);
          Body.setAngularVelocity(pogoRef.current.body, 0.03);
        }

        // Jump/Bounce
        if (keys['ArrowUp'] || keys['w'] || keys['W'] || keys[' ']) {
          Body.applyForce(spring, spring.position, { x: 0, y: -0.015 });
        }

        // Move left/right
        if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
          Body.applyForce(pogoRef.current.body, pogoRef.current.body.position,
            { x: -forceAmount, y: 0 });
        }
        if (keys['ArrowRight'] || keys['d'] || keys['D']) {
          Body.applyForce(pogoRef.current.body, pogoRef.current.body.position,
            { x: forceAmount, y: 0 });
        }
      }
    });

    Render.run(render);
    const runner = Runner.create();
    Runner.run(runner, engine);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      Render.stop(render);
      Runner.stop(runner);
      Engine.clear(engine);
      render.canvas.remove();
    };
  }, []);

  const handleRestart = () => {
    setIsGameOver(false);
    setHasWon(false);
    window.location.reload();
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh' }}>
      <div ref={canvasRef} />

      <div style={{
        position: 'absolute',
        top: 20,
        left: 20,
        color: 'white',
        fontSize: '18px',
        backgroundColor: 'rgba(0,0,0,0.5)',
        padding: '10px',
        borderRadius: '5px',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div><strong>Controls:</strong></div>
        <div>Arrow Keys / WASD to move and tilt</div>
        <div>Space / Up Arrow to bounce</div>
        <div>Avoid red spikes! Reach the green flag!</div>
      </div>

      {isGameOver && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          backgroundColor: 'rgba(255,0,0,0.9)',
          padding: '40px',
          borderRadius: '10px',
          textAlign: 'center',
          color: 'white',
          fontFamily: 'Arial, sans-serif'
        }}>
          <h1 style={{ margin: '0 0 20px 0', fontSize: '48px' }}>GAME OVER!</h1>
          <p style={{ margin: '0 0 20px 0', fontSize: '24px' }}>You hit a spike!</p>
          <button
            onClick={handleRestart}
            style={{
              padding: '15px 30px',
              fontSize: '20px',
              cursor: 'pointer',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '5px'
            }}
          >
            Restart
          </button>
        </div>
      )}

      {hasWon && (
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          backgroundColor: 'rgba(0,255,0,0.9)',
          padding: '40px',
          borderRadius: '10px',
          textAlign: 'center',
          color: 'white',
          fontFamily: 'Arial, sans-serif'
        }}>
          <h1 style={{ margin: '0 0 20px 0', fontSize: '48px' }}>YOU WIN!</h1>
          <p style={{ margin: '0 0 20px 0', fontSize: '24px' }}>Congratulations!</p>
          <button
            onClick={handleRestart}
            style={{
              padding: '15px 30px',
              fontSize: '20px',
              cursor: 'pointer',
              backgroundColor: '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '5px'
            }}
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  );
}
