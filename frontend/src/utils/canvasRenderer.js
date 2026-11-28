/**
 * Canvas Renderer Engine for ITF (Invisible Teacher Flow)
 * Native Canvas Resolution: 1920 x 1080 (16:9)
 * Progressive 60fps Hand-drawn Annotation & Diagram Engine
 */

export const CANVAS_WIDTH = 1920;
export const CANVAS_HEIGHT = 1080;

/**
 * Draws the default Kinematics Slide background
 */
export function drawDefaultSlide(ctx, lesson = {}) {
  const question = lesson?.question || {};

  // Background base
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle modern grid / dot pattern on the board for realistic smartboard feel
  ctx.fillStyle = 'rgba(241, 245, 249, 0.85)';
  for (let x = 40; x < CANVAS_WIDTH; x += 40) {
    for (let y = 40; y < CANVAS_HEIGHT; y += 40) {
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Vertical subtle divider separating Question Zone (Left) and Solution Zone (Right)
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(960, 50);
  ctx.lineTo(960, 1030);
  ctx.stroke();
  ctx.setLineDash([]);

  // =================== LEFT HALF: QUESTION ZONE ===================
  // Category Pill
  ctx.fillStyle = '#EEF2FF';
  roundRect(ctx, 140, 70, 240, 42, 21);
  ctx.fill();
  ctx.strokeStyle = '#C7D2FE';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '600 16px Inter, sans-serif';
  ctx.fillStyle = '#4F46E5';
  ctx.textBaseline = 'middle';
  ctx.fillText('PHYSICS • KINEMATICS', 160, 91);

  // Question Title
  ctx.font = '700 36px Inter, sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.fillText(question.title || 'QUESTION 04', 140, 155);

  // Topic Subtitle
  ctx.font = '500 20px Inter, sans-serif';
  ctx.fillStyle = '#64748B';
  ctx.fillText(lesson.topic || 'Motion in a Straight Line', 140, 195);

  // Question Description
  ctx.font = '500 24px Inter, sans-serif';
  ctx.fillStyle = '#1E293B';
  ctx.fillText(question.text || '', 140, 270);

  // Equation Box Card (Whiteboard focus)
  if (question.equation) {
    ctx.fillStyle = '#F8FAFC';
    roundRect(ctx, 140, 315, 560, 110, 16);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Equation Math Text
    ctx.font = '700 44px "Kalam", cursive, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(question.equation, 175, 375);
  }

  // Subtext / Target question
  if (question.subtext) {
    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText(question.subtext, 140, 480);
  }

  // Multiple Choice Options Grid
  const options = question.options || [];
  options.forEach((opt, idx) => {
    const isCol1 = idx % 2 === 0;
    const isRow1 = idx < 2;
    const optX = isCol1 ? 140 : 420;
    const optY = isRow1 ? 560 : 670;

    // Option container card
    ctx.fillStyle = '#F8FAFC';
    roundRect(ctx, optX, optY, 230, 75, 12);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Option text
    ctx.font = '600 28px Inter, sans-serif';
    ctx.fillStyle = '#1E293B';
    ctx.fillText(opt.text || '', optX + 35, optY + 45);
  });

  // =================== RIGHT HALF: SOLUTION ZONE ===================
  // Solution Header Badge
  ctx.fillStyle = '#F0FDF4';
  roundRect(ctx, 1020, 70, 210, 42, 21);
  ctx.fill();
  ctx.strokeStyle = '#BBF7D0';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = '700 16px Inter, sans-serif';
  ctx.fillStyle = '#16A34A';
  ctx.fillText('LIVE SOLUTION', 1045, 91);

  ctx.font = '700 30px Inter, sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.fillText('Step-by-Step Pedagogy', 1020, 150);

  ctx.restore();
}

/**
 * Helper to draw rounded rectangle
 */
function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Calculates current progress [0, 1] of an annotation based on currentTime
 */
export function getAnnotationProgress(ann, currentTime) {
  if (!ann) return 0;
  const start = typeof ann.startTime === 'number' ? ann.startTime : (Number(ann.start) || 0);
  const end = typeof ann.endTime === 'number' ? ann.endTime : (Number(ann.end) || (start + 2));
  if (currentTime < start) return 0;
  if (currentTime >= end) return 1;
  const duration = end - start;
  if (duration <= 0) return 1;
  const t = (currentTime - start) / duration;
  // Natural pen stroke easing (smooth start and finish)
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
}

/**
 * Progressive Annotation Renderers
 */
export function renderAnnotation(ctx, ann, currentTime, isSelected = false) {
  const progress = getAnnotationProgress(ann, currentTime);
  if (progress <= 0) return null; // Not started yet

  let penTip = null;

  ctx.save();

  switch (ann.type) {
    case 'highlight': {
      // Translucent marker sweep expanding smoothly left-to-right
      const currentWidth = ann.width * progress;
      ctx.fillStyle = ann.color || 'rgba(253, 224, 71, 0.45)';
      
      roundRect(ctx, ann.x, ann.y, currentWidth, ann.height, 8);
      ctx.fill();

      penTip = {
        x: ann.x + currentWidth,
        y: ann.y + ann.height / 2
      };
      break;
    }

    case 'underline': {
      // Sketchy red pen line drawing left-to-right with slight organic waviness
      const currentWidth = ann.width * progress;
      ctx.strokeStyle = ann.color || '#EF4444';
      ctx.lineWidth = ann.lineWidth || 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      const segments = Math.max(2, Math.floor(currentWidth / 15));
      for (let i = 0; i <= segments; i++) {
        const segX = ann.x + (currentWidth * (i / segments));
        const wave = Math.sin(i * 0.9) * 1.5;
        const segY = ann.y + wave;
        if (i === 0) ctx.moveTo(segX, segY);
        else ctx.lineTo(segX, segY);
      }
      ctx.stroke();

      penTip = {
        x: ann.x + currentWidth,
        y: ann.y
      };
      break;
    }

    case 'diagram_motion': {
      // Phase 2: Hand-drawn 1D Particle Motion Diagram
      // Track line from ann.x to ann.x + ann.width at ann.y
      const startX = ann.x || 1040;
      const trackY = ann.y || 250;
      const totalWidth = ann.width || 640;
      const endX = startX + totalWidth;

      // Stage 1 (0 to 0.35): Motion Track Line
      const trackProgress = Math.min(1, progress / 0.35);
      const currTrackX = startX + totalWidth * trackProgress;

      ctx.strokeStyle = ann.trackColor || '#64748B';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(startX, trackY);
      ctx.lineTo(currTrackX, trackY);
      ctx.stroke();

      // Tick marks on track line
      if (trackProgress > 0.05) {
        ctx.beginPath();
        ctx.moveTo(startX, trackY - 10);
        ctx.lineTo(startX, trackY + 10);
        ctx.stroke();
      }
      if (trackProgress >= 1) {
        ctx.beginPath();
        ctx.moveTo(endX, trackY - 10);
        ctx.lineTo(endX, trackY + 10);
        ctx.stroke();
      }

      penTip = { x: currTrackX, y: trackY };

      // Stage 2 (0.35 to 0.55): Left Point (t = 0, v = 0)
      if (progress > 0.35) {
        const pt1Prog = Math.min(1, (progress - 0.35) / 0.20);
        
        // Start Dot (Particle at Rest)
        ctx.fillStyle = ann.particleColor || '#0284C7';
        ctx.beginPath();
        ctx.arc(startX, trackY, 7 * pt1Prog, 0, Math.PI * 2);
        ctx.fill();

        // Start Label: t = 0, v = 0
        ctx.font = '700 22px "Kalam", cursive, sans-serif';
        ctx.fillStyle = '#1E3A8A';
        ctx.textBaseline = 'top';

        ctx.save();
        ctx.beginPath();
        ctx.rect(startX - 20, trackY + 15, 200 * pt1Prog, 40);
        ctx.clip();
        ctx.fillText(ann.startLabel || 't = 0, v = 0 (Rest)', startX - 10, trackY + 18);
        ctx.restore();

        penTip = { x: startX + 80 * pt1Prog, y: trackY + 28 };
      }

      // Stage 3 (0.55 to 0.80): Curved Trajectory Motion Arrow
      if (progress > 0.55) {
        const arrowProg = Math.min(1, (progress - 0.55) / 0.25);
        const ctrlX = startX + totalWidth / 2;
        const ctrlY = trackY - 60; // Curved upward arch

        ctx.strokeStyle = ann.arrowColor || '#D97706'; // Amber arrow
        ctx.fillStyle = ann.arrowColor || '#D97706';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';

        // Draw curved bezier arc
        ctx.beginPath();
        ctx.moveTo(startX + 10, trackY - 15);
        const steps = 15;
        const currentSteps = Math.floor(steps * arrowProg);
        for (let i = 1; i <= currentSteps; i++) {
          const t = (i / steps);
          const px = (1 - t) * (1 - t) * (startX + 10) + 2 * (1 - t) * t * ctrlX + t * t * (endX - 10);
          const py = (1 - t) * (1 - t) * (trackY - 15) + 2 * (1 - t) * t * ctrlY + t * t * (trackY - 15);
          ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Current point on arc
        const currT = arrowProg;
        const arcX = (1 - currT) * (1 - currT) * (startX + 10) + 2 * (1 - currT) * currT * ctrlX + currT * currT * (endX - 10);
        const arcY = (1 - currT) * (1 - currT) * (trackY - 15) + 2 * (1 - currT) * currT * ctrlY + currT * currT * (trackY - 15);

        // Arrowhead at end
        if (arrowProg > 0.9) {
          ctx.beginPath();
          ctx.moveTo(endX - 8, trackY - 15);
          ctx.lineTo(endX - 24, trackY - 26);
          ctx.lineTo(endX - 22, trackY - 10);
          ctx.closePath();
          ctx.fill();
        }

        // Trajectory text label above curve
        ctx.font = '600 20px "Kalam", cursive, sans-serif';
        ctx.fillStyle = '#B45309';
        ctx.fillText(ann.motionLabel || 'Motion: s(t) ──▶', ctrlX - 70, ctrlY - 10);

        penTip = { x: arcX, y: arcY };
      }

      // Stage 4 (0.80 to 1.0): Right Point (t = ?, v = 0)
      if (progress > 0.80) {
        const pt2Prog = Math.min(1, (progress - 0.80) / 0.20);

        // End Dot (Stops again)
        ctx.fillStyle = '#EF4444'; // Red dot: stops again!
        ctx.beginPath();
        ctx.arc(endX, trackY, 7 * pt2Prog, 0, Math.PI * 2);
        ctx.fill();

        // End Label: t = ?, v = 0
        ctx.font = '700 22px "Kalam", cursive, sans-serif';
        ctx.fillStyle = '#DC2626';
        ctx.textBaseline = 'top';

        ctx.save();
        ctx.beginPath();
        ctx.rect(endX - 100, trackY + 15, 200 * pt2Prog, 40);
        ctx.clip();
        ctx.fillText(ann.endLabel || 't = ? (v = 0 again)', endX - 90, trackY + 18);
        ctx.restore();

        penTip = { x: endX, y: trackY + 28 };
      }
      break;
    }

    case 'line': {
      // Generic hand-drawn line
      const currentX = ann.x1 + (ann.x2 - ann.x1) * progress;
      const currentY = ann.y1 + (ann.y2 - ann.y1) * progress;

      ctx.strokeStyle = ann.color || '#334155';
      ctx.lineWidth = ann.lineWidth || 3;
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(ann.x1, ann.y1);
      ctx.lineTo(currentX, currentY);
      ctx.stroke();

      penTip = { x: currentX, y: currentY };
      break;
    }

    case 'point': {
      // Concentric point / dot with label
      ctx.fillStyle = ann.color || '#0284C7';
      ctx.beginPath();
      ctx.arc(ann.x, ann.y, (ann.radius || 6) * progress, 0, Math.PI * 2);
      ctx.fill();

      if (ann.label) {
        ctx.font = `${ann.fontWeight || '600'} ${ann.fontSize || 20}px "Kalam", cursive, sans-serif`;
        ctx.fillStyle = ann.labelColor || ann.color || '#1E3A8A';
        ctx.textBaseline = 'middle';
        ctx.fillText(ann.label, ann.x + 15, ann.y);
      }

      penTip = { x: ann.x, y: ann.y };
      break;
    }

    case 'box': {
      // Hand-drawn rectangular bounding box around answer (e.g. t = 4 s)
      const x = ann.x;
      const y = ann.y;
      const w = ann.width || 220;
      const h = ann.height || 60;

      ctx.strokeStyle = ann.color || '#059669'; // Emerald box
      ctx.lineWidth = ann.lineWidth || 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const perimeter = 2 * (w + h);
      const drawDist = perimeter * progress;

      ctx.beginPath();
      ctx.moveTo(x, y);

      // Top edge
      if (drawDist > 0) {
        const topW = Math.min(w, drawDist);
        ctx.lineTo(x + topW, y);
      }
      // Right edge
      if (drawDist > w) {
        const rightH = Math.min(h, drawDist - w);
        ctx.lineTo(x + w, y + rightH);
      }
      // Bottom edge
      if (drawDist > w + h) {
        const bottomW = Math.min(w, drawDist - w - h);
        ctx.lineTo(x + w - bottomW, y + h);
      }
      // Left edge
      if (drawDist > 2 * w + h) {
        const leftH = Math.min(h, drawDist - 2 * w - h);
        ctx.lineTo(x, y + h - leftH);
      }
      ctx.stroke();

      // Pen tip follows perimeter
      if (drawDist <= w) {
        penTip = { x: x + drawDist, y: y };
      } else if (drawDist <= w + h) {
        penTip = { x: x + w, y: y + (drawDist - w) };
      } else if (drawDist <= 2 * w + h) {
        penTip = { x: x + w - (drawDist - w - h), y: y + h };
      } else {
        penTip = { x: x, y: y + h - (drawDist - 2 * w - h) };
      }
      break;
    }

    case 'write': {
      // Kalam handwriting font in teacher blue revealed smoothly left-to-right
      ctx.font = `${ann.fontWeight || '700'} ${ann.fontSize || 32}px ${ann.fontFamily || 'Kalam'}, cursive, sans-serif`;
      ctx.fillStyle = ann.color || '#1E3A8A';
      ctx.textBaseline = 'middle';

      const textToDraw = String(ann.text ?? ann.title ?? '');
      const totalWidth = ctx.measureText(textToDraw).width;
      const revealWidth = totalWidth * progress + 20;

      ctx.save();
      ctx.beginPath();
      ctx.rect(ann.x - 5, ann.y - (ann.fontSize || 32), revealWidth, (ann.fontSize || 32) * 2 + 10);
      ctx.clip();

      ctx.fillText(textToDraw, ann.x, ann.y);
      ctx.restore();

      penTip = {
        x: Math.min(ann.x + totalWidth, ann.x + totalWidth * progress),
        y: ann.y
      };
      break;
    }

    case 'circle': {
      // Hand-drawn green oval drawing progressively 0 to 2pi
      ctx.strokeStyle = ann.color || '#16A34A';
      ctx.lineWidth = ann.lineWidth || 4.5;
      ctx.lineCap = 'round';

      const currentAngle = progress * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        ann.x,
        ann.y,
        ann.radiusX || 85,
        ann.radiusY || 42,
        -0.05,
        0,
        currentAngle
      );
      ctx.stroke();

      const cos = Math.cos(currentAngle);
      const sin = Math.sin(currentAngle);
      penTip = {
        x: ann.x + (ann.radiusX || 85) * cos,
        y: ann.y + (ann.radiusY || 42) * sin
      };
      break;
    }

    case 'arrow': {
      // Directional arrow drawing shaft first, then arrowhead
      ctx.strokeStyle = ann.color || '#16A34A';
      ctx.fillStyle = ann.color || '#16A34A';
      ctx.lineWidth = ann.width || 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const startX = typeof ann.fromX === 'number' ? ann.fromX : (Number(ann.x) || 1040);
      const startY = typeof ann.fromY === 'number' ? ann.fromY : (Number(ann.y) || 300);
      const endX = typeof ann.toX === 'number' ? ann.toX : (startX + (Number(ann.width) || 120));
      const endY = typeof ann.toY === 'number' ? ann.toY : startY;
      const ctrlX = typeof ann.controlX === 'number' ? ann.controlX : (startX + endX) / 2;
      const ctrlY = typeof ann.controlY === 'number' ? ann.controlY : (startY + endY) / 2;

      const shaftProgress = Math.min(1, progress / 0.85);
      const t = shaftProgress;
      const currentX = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * ctrlX + t * t * endX;
      const currentY = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * ctrlY + t * t * endY;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      const steps = Math.max(5, Math.floor(shaftProgress * 20));
      for (let i = 1; i <= steps; i++) {
        const subT = (i / steps) * shaftProgress;
        const px = (1 - subT) * (1 - subT) * startX + 2 * (1 - subT) * subT * ctrlX + subT * subT * endX;
        const py = (1 - subT) * (1 - subT) * startY + 2 * (1 - subT) * subT * ctrlY + subT * subT * endY;
        ctx.lineTo(px, py);
      }
      ctx.stroke();

      if (progress > 0.85) {
        const headProg = (progress - 0.85) / 0.15;
        const dx = endX - ctrlX;
        const dy = endY - ctrlY;
        const angle = Math.atan2(dy, dx);
        const headLength = 22 * headProg;
        const headAngle = Math.PI / 6;

        ctx.beginPath();
        ctx.moveTo(endX, endY);
        ctx.lineTo(
          endX - headLength * Math.cos(angle - headAngle),
          endY - headLength * Math.sin(angle - headAngle)
        );
        ctx.lineTo(
          endX - headLength * Math.cos(angle + headAngle),
          endY - headLength * Math.sin(angle + headAngle)
        );
        ctx.closePath();
        ctx.fill();
      }

      penTip = { x: currentX, y: currentY };
      break;
    }

    default:
      break;
  }

  // Draw Selection / Edit boundary if selected or editing
  if (isSelected) {
    drawSelectionBox(ctx, ann);
  }

  ctx.restore();
  return penTip;
}

/**
 * Draws edit bounds & drag handles around an annotation
 */
function drawSelectionBox(ctx, ann) {
  ctx.save();
  ctx.strokeStyle = '#6366F1';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);

  let x = ann.x || 0;
  let y = ann.y || 0;
  let w = ann.width || 100;
  let h = ann.height || 40;

  if (ann.type === 'write') {
    w = 400;
    h = (ann.fontSize || 32) * 1.5;
    y -= h / 2;
  } else if (ann.type === 'circle') {
    w = (ann.radiusX || 85) * 2;
    h = (ann.radiusY || 42) * 2;
    x -= ann.radiusX || 85;
    y -= ann.radiusY || 42;
  } else if (ann.type === 'arrow') {
    x = Math.min(ann.fromX, ann.toX) - 10;
    y = Math.min(ann.fromY, ann.toY) - 10;
    w = Math.abs(ann.toX - ann.fromX) + 20;
    h = Math.abs(ann.toY - ann.fromY) + 20;
  } else if (ann.type === 'diagram_motion') {
    w = ann.width || 640;
    h = 90;
    y -= 40;
  }

  ctx.strokeRect(x - 6, y - 6, w + 12, h + 12);

  // Drag handle dot in top-right
  ctx.fillStyle = '#6366F1';
  ctx.beginPath();
  ctx.arc(x + w + 6, y - 6, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the Glowing Red Laser Pointer
 */
export function drawLaserPointer(ctx, x, y, isDrawing = true) {
  if (!x || !y) return;

  ctx.save();

  const outerRadius = isDrawing ? 22 : 16;
  const gradient = ctx.createRadialGradient(x, y, 2, x, y, outerRadius);
  gradient.addColorStop(0, 'rgba(239, 68, 68, 0.95)');
  gradient.addColorStop(0.35, 'rgba(239, 68, 68, 0.45)');
  gradient.addColorStop(0.7, 'rgba(248, 113, 113, 0.2)');
  gradient.addColorStop(1, 'rgba(239, 68, 68, 0)');

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, outerRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x, y, isDrawing ? 3.5 : 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Calculates current laser position given annotations and currentTime
 */
export function calculateLaserPosition(annotations = [], currentTime) {
  if (!Array.isArray(annotations) || annotations.length === 0) {
    return {
      pos: { x: 960, y: 540 },
      isDrawing: false,
      activeAnn: null
    };
  }

  // Find currently active stroke
  const activeAnn = annotations.find((ann) => {
    if (!ann) return false;
    const start = typeof ann.startTime === 'number' ? ann.startTime : (Number(ann.start) || 0);
    const end = typeof ann.endTime === 'number' ? ann.endTime : (Number(ann.end) || (start + 2));
    return currentTime >= start && currentTime <= end;
  });

  if (activeAnn) {
    const progress = getAnnotationProgress(activeAnn, currentTime);
    return {
      pos: getAnnotationPenTip(activeAnn, progress),
      isDrawing: true,
      activeAnn
    };
  }

  // If in between strokes, glide smoothly from last ended stroke to upcoming stroke
  const pastAnns = annotations
    .filter((a) => {
      if (!a) return false;
      const end = typeof a.endTime === 'number' ? a.endTime : (Number(a.end) || 0);
      return end <= currentTime;
    })
    .sort((a, b) => {
      const endA = typeof a.endTime === 'number' ? a.endTime : (Number(a.end) || 0);
      const endB = typeof b.endTime === 'number' ? b.endTime : (Number(b.end) || 0);
      return endB - endA;
    });

  const futureAnns = annotations
    .filter((a) => {
      if (!a) return false;
      const start = typeof a.startTime === 'number' ? a.startTime : (Number(a.start) || 0);
      return start > currentTime;
    })
    .sort((a, b) => {
      const startA = typeof a.startTime === 'number' ? a.startTime : (Number(a.start) || 0);
      const startB = typeof b.startTime === 'number' ? b.startTime : (Number(b.start) || 0);
      return startA - startB;
    });

  const prev = pastAnns[0];
  const next = futureAnns[0];

  if (prev && next) {
    const prevEnd = typeof prev.endTime === 'number' ? prev.endTime : (Number(prev.end) || 0);
    const nextStart = typeof next.startTime === 'number' ? next.startTime : (Number(next.start) || 0);
    const gap = Math.max(0.1, nextStart - prevEnd);
    const elapsed = currentTime - prevEnd;
    const t = Math.max(0, Math.min(1, elapsed / gap));
    const easeT = t * t * (3 - 2 * t);

    const prevTip = getAnnotationPenTip(prev, 1);
    const nextStartTip = getAnnotationPenTip(next, 0);

    const hoverFloatY = Math.sin(currentTime * 3) * 5;
    const hoverFloatX = Math.cos(currentTime * 2.5) * 4;

    return {
      pos: {
        x: prevTip.x + (nextStartTip.x - prevTip.x) * easeT + hoverFloatX,
        y: prevTip.y + (nextStartTip.y - prevTip.y) * easeT + hoverFloatY
      },
      isDrawing: false,
      activeAnn: null
    };
  }

  if (prev) {
    const tip = getAnnotationPenTip(prev, 1);
    return {
      pos: {
        x: tip.x + Math.cos(currentTime * 2) * 5,
        y: tip.y + Math.sin(currentTime * 2) * 5
      },
      isDrawing: false,
      activeAnn: null
    };
  }

  if (next) {
    const tip = getAnnotationPenTip(next, 0);
    return {
      pos: {
        x: tip.x + Math.cos(currentTime * 2) * 5,
        y: tip.y + Math.sin(currentTime * 2) * 5
      },
      isDrawing: false,
      activeAnn: null
    };
  }

  // Default natural rest position
  return {
    pos: { x: 960, y: 540 },
    isDrawing: false,
    activeAnn: null
  };
}

/**
 * Returns pen tip point for an annotation at progress t
 */
function getAnnotationPenTip(ann, t) {
  switch (ann.type) {
    case 'highlight':
      return { x: ann.x + ann.width * t, y: ann.y + ann.height / 2 };
    case 'underline':
      return { x: ann.x + ann.width * t, y: ann.y };
    case 'diagram_motion': {
      const startX = ann.x || 1040;
      const trackY = ann.y || 250;
      const totalWidth = ann.width || 640;
      const endX = startX + totalWidth;

      if (t <= 0.35) {
        return { x: startX + totalWidth * (t / 0.35), y: trackY };
      } else if (t <= 0.55) {
        return { x: startX + 30, y: trackY + 20 };
      } else if (t <= 0.80) {
        const subT = (t - 0.55) / 0.25;
        const ctrlX = startX + totalWidth / 2;
        const ctrlY = trackY - 60;
        const px = (1 - subT) * (1 - subT) * (startX + 10) + 2 * (1 - subT) * subT * ctrlX + subT * subT * (endX - 10);
        const py = (1 - subT) * (1 - subT) * (trackY - 15) + 2 * (1 - subT) * subT * ctrlY + subT * subT * (trackY - 15);
        return { x: px, y: py };
      } else {
        return { x: endX, y: trackY + 20 };
      }
    }
    case 'box': {
      const x = ann.x;
      const y = ann.y;
      const w = ann.width || 220;
      const h = ann.height || 60;
      const perimeter = 2 * (w + h);
      const drawDist = perimeter * t;
      if (drawDist <= w) return { x: x + drawDist, y: y };
      if (drawDist <= w + h) return { x: x + w, y: y + (drawDist - w) };
      if (drawDist <= 2 * w + h) return { x: x + w - (drawDist - w - h), y: y + h };
      return { x: x, y: y + h - (drawDist - 2 * w - h) };
    }
    case 'write': {
      const estimatedWidth = (ann.text?.length || 20) * (ann.fontSize ? ann.fontSize * 0.48 : 16);
      return { x: ann.x + estimatedWidth * t, y: ann.y };
    }
    case 'circle': {
      const angle = t * Math.PI * 2;
      return {
        x: ann.x + (ann.radiusX || 85) * Math.cos(angle),
        y: ann.y + (ann.radiusY || 42) * Math.sin(angle)
      };
    }
    case 'arrow': {
      const startX = typeof ann.fromX === 'number' ? ann.fromX : (Number(ann.x) || 1040);
      const startY = typeof ann.fromY === 'number' ? ann.fromY : (Number(ann.y) || 300);
      const endX = typeof ann.toX === 'number' ? ann.toX : (startX + (Number(ann.width) || 120));
      const endY = typeof ann.toY === 'number' ? ann.toY : startY;
      const ctrlX = typeof ann.controlX === 'number' ? ann.controlX : (startX + endX) / 2;
      const ctrlY = typeof ann.controlY === 'number' ? ann.controlY : (startY + endY) / 2;
      const px = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * ctrlX + t * t * endX;
      const py = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * ctrlY + t * t * endY;
      return { x: px, y: py };
    }
    case 'line':
      return { x: ann.x1 + (ann.x2 - ann.x1) * t, y: ann.y1 + (ann.y2 - ann.y1) * t };
    default:
      return { x: ann.x || 100, y: ann.y || 100 };
  }
}
