// Physics Kinematics Demo Data: s = 6t² - t³
// Motion in a Straight Line - Question 04
// 3-Phase Teaching Pedagogy:
// Phase 1 (0s–14s): Understand the Question (Highlight & Underline key clues)
// Phase 2 (14s–22s): Visualize with a Diagram (1D Motion track before calculus)
// Phase 3 (22s–55s): Step-by-Step Derivation & Answer (v = ds/dt, roots, box answer, circle option)

export const physicsDemoLesson = {
  id: 'kinematics-q04',
  isDefaultDemo: true,
  title: 'Kinematics • Question 04',
  topic: 'Motion in a Straight Line',
  difficulty: 'Class 11 / JEE Main',
  totalDuration: 55, // seconds
  audioSrc: '/sample_audio.mp3',
  question: {
    title: 'QUESTION 04',
    category: 'Kinematics • 1D Motion',
    text: 'The displacement of a particle, starting from rest (at t = 0), is given by:',
    equation: 's = 6t² - t³',
    subtext: 'Find the time t at which the velocity of the particle becomes zero again.',
    options: [
      { id: 'A', text: '(A)  2 s', value: 2 },
      { id: 'B', text: '(B)  4 s', value: 4, isCorrect: true },
      { id: 'C', text: '(C)  6 s', value: 6 },
      { id: 'D', text: '(D)  8 s', value: 8 }
    ]
  },
  // Annotations organized strictly into 3-Phase Teaching Pedagogy
  annotations: [
    // =========================================================================
    // PHASE 1: UNDERSTAND THE QUESTION (0s – 14s)
    // =========================================================================
    {
      id: 'step-p1-1',
      phase: 1,
      type: 'highlight',
      target: 'initial-condition',
      title: 'Highlight Initial Rest (t = 0)',
      startTime: 2.5,
      endTime: 5.5,
      x: 485,
      y: 250,
      width: 370,
      height: 38,
      color: 'rgba(253, 224, 71, 0.45)', // Translucent yellow marker
      spokenText: 'starting from rest at t equals 0'
    },
    {
      id: 'step-p1-2',
      phase: 1,
      type: 'underline',
      target: 'equation',
      title: 'Underline Given Displacement s(t)',
      startTime: 6.0,
      endTime: 9.5,
      x: 170,
      y: 400,
      width: 320,
      height: 10,
      lineWidth: 4,
      color: '#EF4444', // Sketchy red pen
      spokenText: 'displacement s equals 6t² - t³'
    },
    {
      id: 'step-p1-3',
      phase: 1,
      type: 'highlight',
      target: 'target-condition',
      title: 'Highlight Target: Velocity Zero Again',
      startTime: 10.0,
      endTime: 13.5,
      x: 375,
      y: 460,
      width: 485,
      height: 38,
      color: 'rgba(253, 224, 71, 0.45)', // Yellow sweep
      spokenText: 'velocity becomes zero again'
    },

    // =========================================================================
    // PHASE 2: VISUALIZE WITH A DIAGRAM (14s – 22s)
    // =========================================================================
    {
      id: 'step-p2-header',
      phase: 2,
      type: 'write',
      title: 'Diagram Title: 1D Particle Motion',
      startTime: 14.0,
      endTime: 16.0,
      x: 1040,
      y: 195,
      fontSize: 24,
      fontWeight: '700',
      fontFamily: 'Kalam',
      color: '#475569',
      text: 'Visualizing 1D Particle Motion (Diagram First):'
    },
    {
      id: 'step-p2-diagram',
      phase: 2,
      type: 'diagram_motion',
      title: 'Sketch 1D Motion Track & Endpoints',
      startTime: 16.0,
      endTime: 22.0,
      x: 1050,
      y: 270,
      width: 630,
      startLabel: 't = 0, v = 0 (Rest)',
      endLabel: 't = ?, v = 0 (Stops again)',
      motionLabel: 'Forward Motion s(t) ──▶',
      trackColor: '#64748B',
      particleColor: '#0284C7',
      arrowColor: '#D97706'
    },

    // =========================================================================
    // PHASE 3: STEP-BY-STEP DERIVATION & ANSWER (22s – 55s)
    // =========================================================================
    {
      id: 'step-p3-1',
      phase: 3,
      type: 'write',
      title: 'Step 1: Differentiate for Velocity',
      startTime: 22.5,
      endTime: 28.5,
      x: 1040,
      y: 360,
      fontSize: 32,
      fontWeight: '700',
      fontFamily: 'Kalam',
      color: '#0284C7', // Sky Blue
      text: 'v = ds/dt = d/dt (6t² - t³)'
    },
    {
      id: 'step-p3-2',
      phase: 3,
      type: 'write',
      title: 'Step 2: Velocity Function',
      startTime: 29.0,
      endTime: 34.5,
      x: 1040,
      y: 435,
      fontSize: 34,
      fontWeight: '700',
      fontFamily: 'Kalam',
      color: '#1E3A8A', // Deep Teacher Blue
      text: '⟹ v(t) = 12t - 3t²'
    },
    {
      id: 'step-p3-3',
      phase: 3,
      type: 'write',
      title: 'Step 3: Set Velocity Equal to Zero',
      startTime: 35.0,
      endTime: 40.5,
      x: 1040,
      y: 510,
      fontSize: 32,
      fontWeight: '600',
      fontFamily: 'Kalam',
      color: '#475569',
      text: 'For zero velocity, set 12t - 3t² = 0'
    },
    {
      id: 'step-p3-4',
      phase: 3,
      type: 'write',
      title: 'Step 4: Factorize & Solve Roots',
      startTime: 41.0,
      endTime: 46.5,
      x: 1040,
      y: 585,
      fontSize: 34,
      fontWeight: '700',
      fontFamily: 'Kalam',
      color: '#1E3A8A',
      text: '3t (4 - t) = 0  ⟹  t = 0  or  t = 4 s'
    },
    {
      id: 'step-p3-5',
      phase: 3,
      type: 'write',
      title: 'Step 5: Conclude Final Time',
      startTime: 47.0,
      endTime: 49.5,
      x: 1050,
      y: 675,
      fontSize: 36,
      fontWeight: '700',
      fontFamily: 'Kalam',
      color: '#059669', // Emerald
      text: 'Ans:  t = 4 s  ✓'
    },
    {
      id: 'step-p3-6',
      phase: 3,
      type: 'box',
      title: 'Box Final Answer (t = 4 s)',
      startTime: 49.5,
      endTime: 51.5,
      x: 1035,
      y: 642,
      width: 250,
      height: 64,
      lineWidth: 3.5,
      color: '#059669' // Emerald Answer Box
    },
    {
      id: 'step-p3-7',
      phase: 3,
      type: 'arrow',
      title: 'Arrow pointing to Option (B)',
      startTime: 51.5,
      endTime: 53.0,
      fromX: 1030,
      fromY: 670,
      toX: 550,
      toY: 600,
      controlX: 790,
      controlY: 650,
      color: '#16A34A',
      width: 4
    },
    {
      id: 'step-p3-8',
      phase: 3,
      type: 'circle',
      target: 'option-B',
      title: 'Circle Correct Option (B) 4 s',
      startTime: 53.0,
      endTime: 55.0,
      x: 535,
      y: 597,
      radiusX: 88,
      radiusY: 42,
      color: '#16A34A', // Green hand-drawn circle
      lineWidth: 4.5
    }
  ]
};
