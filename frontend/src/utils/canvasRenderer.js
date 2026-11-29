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
  ctx.textBaseline = 'alphabetic';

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
  ctx.textBaseline = 'middle';
  ctx.fillText('LIVE SOLUTION', 1045, 91);
  ctx.textBaseline = 'alphabetic';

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
 * Wraps text into multiple lines if it exceeds maxWidth.
 * Also dynamically scales font size if needed.
 */
export function wrapAndMeasureText(ctx, text, maxWidth, initialFontSize = 30) {
  let fontSize = initialFontSize;
  const fontFamily = 'Kalam, cursive, sans-serif';
  ctx.font = `700 ${fontSize}px ${fontFamily}`;

  const cleanText = String(text || '').trim();
  if (!cleanText) return { lines: [''], fontSize, lineHeight: Math.round(fontSize * 1.35) };

  const words = cleanText.split(/\s+/);
  let testWidth = ctx.measureText(cleanText).width;

  // Scale down slightly if single expression or words are long
  while (testWidth > maxWidth * 2.2 && fontSize > 22) {
    fontSize -= 2;
    ctx.font = `700 ${fontSize}px ${fontFamily}`;
    testWidth = ctx.measureText(cleanText).width;
  }

  const lineHeight = Math.round(fontSize * 1.35);

  if (testWidth <= maxWidth) {
    return { lines: [cleanText], fontSize, lineHeight };
  }

  const lines = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const w = ctx.measureText(testLine).width;

    if (w <= maxWidth || !currentLine) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }

  return { lines, fontSize, lineHeight };
}

/**
 * Resolves annotation coordinates pixel-accurately:
 * - For left-side actions on uploaded image: maps image-space [0..1000] into imageRect
 * - For right-side actions: applies dynamic layout offsets to avoid overlapping lines
 */
export function resolveAnnotationCoords(ann, imageRect = null, layoutMap = null, isDefaultDemo = false) {
  if (!ann) return { x: 550, y: 250, width: 300, height: 40, radiusX: 50, radiusY: 30 };

  const isImageSide = (ann.type === 'highlight' || ann.type === 'underline' || ann.type === 'circle' || (ann.x < 960 && (ann.phase === 1 || !ann.phase)));

  if (!isDefaultDemo && imageRect && isImageSide) {
    // Exact mapping of [0..1000] coordinates relative to the uploaded image itself
    const normX = (typeof ann.xNorm === 'number' && ann.xNorm <= 1000) 
      ? ann.xNorm 
      : (ann.x <= 1000 ? ann.x : (ann.x / CANVAS_WIDTH) * 1000);
    const normY = (typeof ann.yNorm === 'number' && ann.yNorm <= 1000) 
      ? ann.yNorm 
      : (ann.y <= 1000 ? ann.y : (ann.y / CANVAS_HEIGHT) * 1000);
    const normW = (typeof ann.widthNorm === 'number' && ann.widthNorm <= 1000) 
      ? ann.widthNorm 
      : (ann.width <= 1000 ? ann.width : (ann.width / CANVAS_WIDTH) * 1000);
    const normH = (typeof ann.heightNorm === 'number' && ann.heightNorm <= 1000) 
      ? ann.heightNorm 
      : (ann.height <= 1000 ? ann.height : (ann.height / CANVAS_HEIGHT) * 1000);

    let x = Math.round(imageRect.x + (normX / 1000) * imageRect.width);
    let y = Math.round(imageRect.y + (normY / 1000) * imageRect.height);
    let width = Math.max(12, Math.round((normW / 1000) * imageRect.width));
    let height = Math.max(10, Math.round((normH / 1000) * imageRect.height));

    // STRICT BOUNDARY CLAMPING:
    // Left-side annotations (highlights, underlines, circles) MUST NEVER cross into the right solution area
    // Clamp x and width strictly within imageRect and never exceed center divider (945px)!
    const maxRight = Math.min(imageRect.x + imageRect.width, 945);
    const maxBottom = imageRect.y + imageRect.height;

    if (x < imageRect.x) {
      width = Math.max(12, width - (imageRect.x - x));
      x = imageRect.x;
    }
    if (x >= maxRight - 12) {
      x = maxRight - 12;
      width = 12;
    } else if (x + width > maxRight) {
      width = Math.max(12, maxRight - x);
    }

    if (y < imageRect.y) {
      height = Math.max(10, height - (imageRect.y - y));
      y = imageRect.y;
    }
    if (y + height > maxBottom) {
      height = Math.max(10, maxBottom - y);
    }

    const rawRadX = ann.radiusX ? Math.round((ann.radiusX / 1000) * imageRect.width) : Math.round(width / 2);
    const rawRadY = ann.radiusY ? Math.round((ann.radiusY / 1000) * imageRect.height) : Math.round(height / 2);
    let radiusX = Math.max(40, rawRadX);
    let radiusY = Math.max(16, rawRadY);

    let centerX = ann.type === 'circle' && !ann.radiusX ? Math.round(x + radiusX) : x;
    let centerY = ann.type === 'circle' && !ann.radiusY ? Math.round(y + radiusY) : y;

    // Ensure circle doesn't bleed across center divider
    if (ann.type === 'circle') {
      if (centerX + radiusX > maxRight) {
        centerX = maxRight - radiusX;
      }
      if (centerX - radiusX < imageRect.x) {
        centerX = imageRect.x + radiusX;
      }
    }

    return {
      x: centerX,
      y: centerY,
      width,
      height,
      radiusX,
      radiusY
    };
  }

  // Right-hand solution side or default demo
  let y = ann.y || 250;
  let x = ann.x || 1040;
  let width = ann.width || 300;
  let height = ann.height || 40;

  if (layoutMap && layoutMap[ann.id]) {
    if (typeof layoutMap[ann.id].y === 'number') y = layoutMap[ann.id].y;
    if (typeof layoutMap[ann.id].x === 'number') x = layoutMap[ann.id].x;
    if (typeof layoutMap[ann.id].width === 'number') width = layoutMap[ann.id].width;
    if (typeof layoutMap[ann.id].height === 'number') height = layoutMap[ann.id].height;
  }

  // Clamping for diagram / diagram_motion to avoid collisions with header
  if (ann.type === 'diagram_motion' || ann.type === 'diagram') {
    x = Math.max(1020, Math.min(1060, x));
    y = Math.max(200, Math.min(270, y));
    width = Math.min(680, Math.max(220, width));
  }

  let radiusX = ann.radiusX || (ann.type === 'circle' ? Math.max(40, Math.round(width / 2)) : 85);
  let radiusY = ann.radiusY || (ann.type === 'circle' ? Math.max(16, Math.round(height / 2)) : 42);
  if (ann.type === 'circle') {
    radiusX = Math.max(40, radiusX);
    radiusY = Math.max(16, radiusY);
  }

  return {
    x,
    y,
    width,
    height,
    radiusX,
    radiusY
  };
}

/**
 * Computes non-overlapping vertical layout for solution panel write and box actions.
 * Smart Auto-Scale: If total height of 15+ derivation steps exceeds available 760px (y: 165..925),
 * smoothly scales down stepGap (44px -> 32px) and fontSize (26px -> 21px) uniformly across the panel,
 * and tightly wraps the green box around only the final answer line.
 */
/**
 * Deterministic LaTeX-to-Unicode Math Cleaner
 * Ensures raw LaTeX (\frac, \times, \sqrt, etc.) never renders on the canvas.
 */
export function cleanMathText(text = '') {
  if (!text) return '';
  let s = String(text);

  s = s.replace(/\$\$/g, '').replace(/\$/g, '');
  s = s.replace(/\\\[|\\\]|\\\(|\\\)/g, '');
  s = s.replace(/\\(?:text|mathrm|mathbf|mathit)\{([^}]*)\}/g, '$1');
  s = s.replace(/\\(?:left|right)([\[\]()|.])/g, '$1');

  s = s.replace(/\\frac\s*\{1\}\s*\{2\}/g, '½');
  s = s.replace(/\\frac\s*\{1\}\s*\{3\}/g, '⅓');
  s = s.replace(/\\frac\s*\{2\}\s*\{3\}/g, '⅔');
  s = s.replace(/\\frac\s*\{1\}\s*\{4\}/g, '¼');
  s = s.replace(/\\frac\s*\{3\}\s*\{4\}/g, '¾');
  s = s.replace(/\\frac\s*\{([^}]+)\}\s*\{([^}]+)\}/g, '($1/$2)');

  s = s.replace(/\\times/g, '×')
       .replace(/\\cdot/g, '·')
       .replace(/\\div/g, '÷')
       .replace(/\\pm/g, '±')
       .replace(/\\approx/g, '≈')
       .replace(/\\neq/g, '≠')
       .replace(/\\leq/g, '≤')
       .replace(/\\geq/g, '≥')
       .replace(/\\implies/g, '⟹')
       .replace(/\\rightarrow|\\to/g, '→');

  s = s.replace(/\\sqrt\s*\{(\d+)\}/g, '√$1');
  s = s.replace(/\\sqrt\s*\{([^}]+)\}/g, '√($1)');
  s = s.replace(/\\pi/g, 'π')
       .replace(/\\theta/g, 'θ')
       .replace(/\\alpha/g, 'α')
       .replace(/\\beta/g, 'β')
       .replace(/\\Delta/g, 'Δ')
       .replace(/\^\{\\circ\}|\\degree/g, '°');

  s = s.replace(/\^\{?2\}?/g, '²')
       .replace(/\^\{?3\}?/g, '³')
       .replace(/_\{?0\}?/g, '₀')
       .replace(/_\{?1\}?/g, '₁')
       .replace(/_\{?2\}?/g, '₂')
       .replace(/_\{?3\}?/g, '₃');

  s = s.replace(/\\/g, '');
  return s.replace(/\s{2,}/g, ' ').trim();
}

export function computeDynamicLayout(ctx, annotations = [], isDefaultDemo = false) {
  const layoutMap = {};
  if (!Array.isArray(annotations) || annotations.length === 0 || isDefaultDemo) {
    return layoutMap;
  }

  const rightSideAnns = annotations
    .filter(a => a && (a.type === 'write' || a.type === 'diagram_motion' || a.type === 'diagram' || a.type === 'box') && ((a.x >= 960) || (a.x >= 500 && a.x <= 1000) || a.phase >= 2))
    .sort((a, b) => {
      const startA = typeof a.startTime === 'number' ? a.startTime : (Number(a.start) || 0);
      const startB = typeof b.startTime === 'number' ? b.startTime : (Number(b.start) || 0);
      return startA - startB;
    });

  if (rightSideAnns.length === 0) return layoutMap;

  const hasDiagram = rightSideAnns.some(a => a.type === 'diagram_motion' || a.type === 'diagram');
  const derivationStartY = hasDiagram ? 375 : 180;
  const availHeightForWrites = Math.max(200, 925 - derivationStartY);

  // Measure total required height at default font size 26px and stepGap 44px
  const writeAnns = rightSideAnns.filter(a => a.type === 'write');
  let totalNeeded = 0;
  writeAnns.forEach(ann => {
    const nominalX = ann.x || 1040;
    const maxWidth = Math.max(300, 1840 - nominalX);
    const text = String(ann.text ?? ann.title ?? '');
    const { lines } = wrapAndMeasureText(ctx, text, maxWidth, 26);
    const itemHeight = (lines.length - 1) * 35 + 44;
    totalNeeded += itemHeight;
  });

  // Calculate uniform scaling factor if needed
  let fontSize = 26;
  let stepGap = 44;
  let lineHeight = Math.round(fontSize * 1.35);

  if (totalNeeded > availHeightForWrites && totalNeeded > 0) {
    const ratio = Math.max(0.55, Math.min(1.0, availHeightForWrites / totalNeeded));
    // Smoothly scale fontSize: 26 -> 21
    fontSize = Math.max(21, Math.min(26, Math.round(21 + (26 - 21) * ((ratio - 0.55) / 0.45))));
    // Smoothly scale stepGap: 44 -> 30
    stepGap = Math.max(28, Math.min(44, Math.round(28 + (44 - 28) * ((ratio - 0.55) / 0.45))));
    lineHeight = Math.round(fontSize * 1.30);
  } else if (writeAnns.length > 0) {
    stepGap = Math.max(36, Math.min(48, Math.round(availHeightForWrites / (writeAnns.length + 1))));
  }

  // Ensure last step never exceeds 910px under any heavy derivation load
  if (writeAnns.length > 1) {
    const maxSafeGap = Math.floor((910 - derivationStartY) / (writeAnns.length - 1));
    stepGap = Math.min(stepGap, Math.max(26, maxSafeGap));
  }

  let currentY = derivationStartY;

  rightSideAnns.forEach((ann) => {
    if (ann.type === 'diagram_motion' || ann.type === 'diagram') {
      const nominalY = 205;
      layoutMap[ann.id] = { y: nominalY, height: 110 };
      return;
    }

    if (ann.type === 'write') {
      const nominalX = ann.x || 1040;
      const maxWidth = Math.max(300, 1840 - nominalX);
      const text = cleanMathText(String(ann.text ?? ann.title ?? ''));
      const { lines } = wrapAndMeasureText(ctx, text, maxWidth, fontSize);

      layoutMap[ann.id] = {
        y: currentY,
        lines,
        lineHeight,
        fontSize
      };

      currentY += (lines.length - 1) * lineHeight + stepGap;
      return;
    }

    if (ann.type === 'box') {
      // Find preceding write action in timeline to frame tightly
      const prevWrite = rightSideAnns.slice(0, rightSideAnns.indexOf(ann)).reverse().find(a => a.type === 'write');
      if (prevWrite && layoutMap[prevWrite.id]) {
        const pLayout = layoutMap[prevWrite.id];
        const pY = pLayout.y;
        const pFontSize = pLayout.fontSize || fontSize;
        const pLineHeight = pLayout.lineHeight || lineHeight;
        const boxH = Math.max(46, pLayout.lines.length * pLineHeight + 16);
        const boxY = pY - Math.round(pFontSize * 0.72);

        ctx.font = `700 ${pFontSize}px Kalam, cursive, sans-serif`;
        let maxW = 0;
        pLayout.lines.forEach(l => {
          maxW = Math.max(maxW, ctx.measureText(l).width);
        });
        const boxW = Math.max(220, Math.min(780, maxW + 28));
        const boxX = Math.max(1020, (prevWrite.x || 1040) - 14);

        layoutMap[ann.id] = { x: boxX, y: boxY, width: boxW, height: boxH };
      } else {
        layoutMap[ann.id] = { x: 1030, y: currentY, width: 280, height: 55 };
        currentY += 60;
      }
      return;
    }
  });

  return layoutMap;
}

/**
 * Calculates current progress [0, 1] of an annotation based on currentTime
 * Zero-Delay Constant-Rhythm Pen Pacing:
 * - write: -0.15s lead-in, steady character-rate speed (~0.058s/char, 0.95s-3.2s), immediate smooth velocity
 * - diagram/diagram_motion: up to 3.6s
 * - highlight/underline: brisk 0.45s - 0.9s; box/circle: 1.0s - 1.2s
 */
export function getAnnotationProgress(ann, currentTime) {
  if (!ann) return 0;
  const start = typeof ann.startTime === 'number' ? ann.startTime : (Number(ann.start) || 0);
  const end = typeof ann.endTime === 'number' ? ann.endTime : (Number(ann.end) || (start + 2));
  const leadIn = ann.type === 'write' ? 0.15 : 0.25;
  const effectiveStart = Math.max(0, start - leadIn);
  if (currentTime < effectiveStart) return 0;

  const totalSlot = Math.max(0.1, end - effectiveStart);
  let effectiveDuration;

  if (ann.type === 'write') {
    const charCount = (ann.text || '').length;
    const naturalDuration = Math.min(3.2, Math.max(0.95, charCount * 0.058));
    effectiveDuration = Math.min(naturalDuration, Math.max(0.85, (end - effectiveStart) * 0.92));
  } else if (ann.type === 'diagram_motion' || ann.type === 'diagram') {
    effectiveDuration = Math.min(totalSlot, 3.6);
  } else if (ann.type === 'highlight' || ann.type === 'underline') {
    effectiveDuration = Math.min(0.9, Math.max(0.45, totalSlot * 0.75));
  } else {
    const naturalDuration = ann.type === 'box' ? 1.2 : 1.0;
    effectiveDuration = Math.min(totalSlot, naturalDuration);
  }

  const elapsed = currentTime - effectiveStart;
  if (elapsed >= effectiveDuration) return 1;

  const raw = elapsed / effectiveDuration;
  if (ann.type === 'write') {
    // Immediate, smooth velocity without lag at t = 0 or mid-line rushing
    return 1 - Math.pow(1 - raw, 1.25);
  }
  return raw < 0.5 ? 2 * raw * raw : -1 + (4 - 2 * raw) * raw;
}

/**
 * Progressive Annotation Renderers
 */
export function renderAnnotation(ctx, ann, currentTime, isSelected = false, imageRect = null, layoutMap = null, isDefaultDemo = false) {
  const progress = getAnnotationProgress(ann, currentTime);
  if (progress <= 0) return null; // Not started yet

  const resolved = resolveAnnotationCoords(ann, imageRect, layoutMap, isDefaultDemo);
  let penTip = null;

  ctx.save();

  switch (ann.type) {
    case 'highlight': {
      // Realistic soft-edged translucent yellow highlighter sweep tightly fitted to text height
      const currentWidth = resolved.width * progress;
      const fittedHeight = Math.max(20, Math.min(resolved.height || 30, 42));
      const highlightColor = (ann.color && !ann.color.includes('250, 204, 21') && !ann.color.includes('253, 224, 71'))
        ? ann.color
        : 'rgba(253, 224, 71, 0.42)';

      ctx.save();
      ctx.shadowColor = 'rgba(253, 224, 71, 0.35)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = highlightColor;
      roundRect(ctx, resolved.x, resolved.y, currentWidth, fittedHeight, 6);
      ctx.fill();
      ctx.restore();

      penTip = {
        x: resolved.x + currentWidth,
        y: resolved.y + fittedHeight / 2
      };
      break;
    }

    case 'underline': {
      // Natural hand-drawn teacher pen underline using smooth quadratic curve segments
      const currentWidth = resolved.width * progress;
      const baselineY = resolved.y + (resolved.height ? resolved.height * 0.85 : 6);
      ctx.strokeStyle = ann.color || '#DC2626';
      ctx.lineWidth = ann.lineWidth || 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (currentWidth > 2) {
        ctx.beginPath();
        const stepPx = 18;
        const segments = Math.max(2, Math.floor(currentWidth / stepPx));
        let prevX = resolved.x;
        let prevY = baselineY;
        ctx.moveTo(prevX, prevY);

        for (let i = 1; i <= segments; i++) {
          const t = i / segments;
          const nextX = resolved.x + currentWidth * t;
          // Subtle organic hand-drawn micro-variation (±2px)
          const wave = Math.sin(i * 1.45) * 1.8 + Math.cos(i * 0.7) * 0.6;
          const nextY = baselineY + wave;
          const midX = (prevX + nextX) / 2;
          const midY = (prevY + nextY) / 2 + (i % 2 === 0 ? 0.8 : -0.8);
          ctx.quadraticCurveTo(prevX, prevY, midX, midY);
          prevX = nextX;
          prevY = nextY;
        }
        ctx.lineTo(prevX, prevY);
        ctx.stroke();

        penTip = {
          x: prevX,
          y: prevY
        };
      }
      break;
    }

    case 'diagram':
    case 'diagram':
    case 'diagram_motion': {
      // Shape-aware Geometry & Physics Diagram Renderer
      const hint = `${ann.shape || ''} ${ann.label || ''} ${ann.title || ''} ${ann.text || ''} ${ann.motionLabel || ''}`.toLowerCase();
      const explicitShape = (ann.shape || '').toLowerCase();

      const resolvedShape =
        explicitShape === 'rectangle' || explicitShape === 'square' || (!explicitShape && /\b(rectangle|square|rect)\b/.test(hint))
          ? 'rectangle'
          : explicitShape === 'triangle' || (!explicitShape && /\b(triangle|hypotenuse|pythagor)\b/.test(hint))
            ? 'triangle'
            : explicitShape === 'circle' || (!explicitShape && /\b(circle|radius|diameter|circumference)\b/.test(hint))
              ? 'circle'
              : (explicitShape === 'motion' || ann.type === 'diagram_motion' || /\b(motion|velocity|displacement|particle|s\(t\))\b/.test(hint))
                ? 'motion'
                : 'rectangle';

      const startX = resolved.x;
      const topY = resolved.y - 20;

      if (resolvedShape === 'rectangle') {
        const w = Math.max(170, Math.min(resolved.width || 240, 320));
        const h = Math.max(95, Math.min(resolved.height || 120, 140));
        const wLabel = cleanMathText(ann.widthLabel || 'L');
        const hLabel = cleanMathText(ann.heightLabel || 'B');
        const topLabel = cleanMathText(ann.label || '');

        ctx.strokeStyle = ann.color || '#2563EB';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 4-sided progressive rectangle: Top -> Right -> Bottom -> Left
        const p1 = Math.min(1, progress / 0.25);
        const p2 = Math.max(0, Math.min(1, (progress - 0.25) / 0.25));
        const p3 = Math.max(0, Math.min(1, (progress - 0.50) / 0.25));
        const p4 = Math.max(0, Math.min(1, (progress - 0.75) / 0.25));

        ctx.beginPath();
        ctx.moveTo(startX, topY);
        ctx.lineTo(startX + w * p1, topY);
        if (p2 > 0) ctx.lineTo(startX + w, topY + h * p2);
        if (p3 > 0) ctx.lineTo(startX + w * (1 - p3), topY + h);
        if (p4 > 0) ctx.lineTo(startX, topY + h * (1 - p4));
        ctx.stroke();

        // Right-angle corner ticks
        if (progress > 0.85) {
          ctx.save();
          ctx.strokeStyle = '#EA580C';
          ctx.lineWidth = 2;
          const tk = 14;
          ctx.strokeRect(startX, topY, tk, tk);
          ctx.strokeRect(startX + w - tk, topY + h - tk, tk, tk);
          ctx.restore();
        }

        // Dimension labels (bottom width & right height)
        ctx.font = '700 20px "Kalam", cursive, sans-serif';
        ctx.fillStyle = '#1E3A8A';
        if (topLabel && progress > 0.15) {
          ctx.fillStyle = '#475569';
          ctx.font = '600 17px "Kalam", cursive, sans-serif';
          ctx.fillText(topLabel, startX, topY - 12);
        }
        ctx.font = '700 20px "Kalam", cursive, sans-serif';
        ctx.fillStyle = '#EA580C';
        if (progress > 0.55) {
          ctx.textAlign = 'center';
          ctx.fillText(wLabel, startX + w / 2, topY + h + 26);
          ctx.textAlign = 'left';
        }
        if (progress > 0.35) {
          ctx.fillText(hLabel, startX + w + 14, topY + h / 2 + 6);
        }

        penTip = p4 > 0
          ? { x: startX, y: topY + h * (1 - p4) }
          : p3 > 0
            ? { x: startX + w * (1 - p3), y: topY + h }
            : p2 > 0
              ? { x: startX + w, y: topY + h * p2 }
              : { x: startX + w * p1, y: topY };
        break;
      }

      if (resolvedShape === 'triangle') {
        const w = Math.max(160, Math.min(resolved.width || 220, 280));
        const h = Math.max(100, Math.min(resolved.height || 125, 145));
        const x1 = startX;
        const y1 = topY + h; // bottom-left (90 deg corner)
        const x2 = startX + w;
        const y2 = topY + h; // bottom-right
        const x3 = startX;
        const y3 = topY; // top-left

        ctx.strokeStyle = ann.color || '#2563EB';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const p1 = Math.min(1, progress / 0.33);
        const p2 = Math.max(0, Math.min(1, (progress - 0.33) / 0.34));
        const p3 = Math.max(0, Math.min(1, (progress - 0.67) / 0.33));

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + (x2 - x1) * p1, y1);
        if (p2 > 0) ctx.lineTo(x2 + (x3 - x2) * p2, y2 + (y3 - y2) * p2);
        if (p3 > 0) ctx.lineTo(x3, y3 + (y1 - y3) * p3);
        ctx.stroke();

        if (progress > 0.85) {
          ctx.save();
          ctx.strokeStyle = '#EA580C';
          ctx.lineWidth = 2;
          ctx.strokeRect(x1, y1 - 14, 14, 14);
          ctx.restore();
        }

        ctx.font = '700 20px "Kalam", cursive, sans-serif';
        ctx.fillStyle = '#EA580C';
        if (progress > 0.3) {
          ctx.textAlign = 'center';
          ctx.fillText(cleanMathText(ann.widthLabel || ann.baseLabel || 'b'), (x1 + x2) / 2, y1 + 26);
          ctx.textAlign = 'left';
        }
        if (progress > 0.7) {
          ctx.fillText(cleanMathText(ann.heightLabel || 'h'), x1 - 46, (y1 + y3) / 2 + 6);
        }

        penTip = p3 > 0
          ? { x: x3, y: y3 + (y1 - y3) * p3 }
          : p2 > 0
            ? { x: x2 + (x3 - x2) * p2, y: y2 + (y3 - y2) * p2 }
            : { x: x1 + (x2 - x1) * p1, y: y1 };
        break;
      }

      if (resolvedShape === 'circle') {
        const r = 56;
        const cx = startX + 90;
        const cy = topY + 62;
        ctx.strokeStyle = ann.color || '#2563EB';
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';

        const circleProg = Math.min(1, progress / 0.75);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2 * circleProg);
        ctx.stroke();

        // Center dot & radius line
        if (progress > 0.6) {
          ctx.fillStyle = '#EA580C';
          ctx.beginPath();
          ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
          ctx.fill();

          const radProg = Math.min(1, (progress - 0.6) / 0.4);
          ctx.strokeStyle = '#EA580C';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + r * radProg, cy);
          ctx.stroke();

          if (radProg > 0.6) {
            ctx.font = '700 20px "Kalam", cursive, sans-serif';
            ctx.fillStyle = '#EA580C';
            ctx.fillText(cleanMathText(ann.widthLabel || ann.radiusLabel || 'r'), cx + r * 0.4, cy - 10);
          }
        }

        const ang = Math.PI * 2 * circleProg;
        penTip = { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r };
        break;
      }

      // Phase 2: Hand-drawn 1D Particle Motion Diagram (only for motion/kinematics)
      const trackY = resolved.y;
      const totalWidth = resolved.width;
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
        
        ctx.fillStyle = ann.particleColor || '#0284C7';
        ctx.beginPath();
        ctx.arc(startX, trackY, 7 * pt1Prog, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '700 20px "Kalam", cursive, sans-serif';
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
        const ctrlY = trackY - 55;

        ctx.strokeStyle = ann.arrowColor || '#D97706';
        ctx.fillStyle = ann.arrowColor || '#D97706';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';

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

        const currT = arrowProg;
        const arcX = (1 - currT) * (1 - currT) * (startX + 10) + 2 * (1 - currT) * currT * ctrlX + currT * currT * (endX - 10);
        const arcY = (1 - currT) * (1 - currT) * (trackY - 15) + 2 * (1 - currT) * currT * ctrlY + currT * currT * (trackY - 15);

        if (arrowProg > 0.9) {
          ctx.beginPath();
          ctx.moveTo(endX - 8, trackY - 15);
          ctx.lineTo(endX - 24, trackY - 26);
          ctx.lineTo(endX - 22, trackY - 10);
          ctx.closePath();
          ctx.fill();
        }

        ctx.font = '600 18px "Kalam", cursive, sans-serif';
        ctx.fillStyle = '#B45309';
        ctx.textAlign = 'center';
        ctx.fillText(ann.motionLabel || 'Motion: s(t) ──▶', ctrlX, ctrlY - 10);
        ctx.textAlign = 'left';

        penTip = { x: arcX, y: arcY };
      }

      // Stage 4 (0.80 to 1.0): Right Point (t = ?, v = 0)
      if (progress > 0.80) {
        const pt2Prog = Math.min(1, (progress - 0.80) / 0.20);

        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(endX, trackY, 7 * pt2Prog, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '700 20px "Kalam", cursive, sans-serif';
        ctx.fillStyle = '#DC2626';
        ctx.textBaseline = 'top';
        ctx.textAlign = 'right';

        ctx.save();
        ctx.beginPath();
        ctx.rect(endX - 260, trackY + 12, 270 * pt2Prog, 50);
        ctx.clip();
        ctx.fillText(ann.endLabel || 't = ? (v = 0 again)', endX, trackY + 18);
        ctx.restore();
        ctx.textAlign = 'left';

        penTip = { x: endX, y: trackY + 28 };
      }
      break;
    }

    case 'line': {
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
      ctx.fillStyle = ann.color || '#0284C7';
      ctx.beginPath();
      ctx.arc(resolved.x, resolved.y, (ann.radius || 6) * progress, 0, Math.PI * 2);
      ctx.fill();

      if (ann.label) {
        ctx.font = `${ann.fontWeight || '600'} ${ann.fontSize || 20}px "Kalam", cursive, sans-serif`;
        ctx.fillStyle = ann.labelColor || ann.color || '#1E3A8A';
        ctx.textBaseline = 'middle';
        ctx.fillText(ann.label, resolved.x + 15, resolved.y);
      }

      penTip = { x: resolved.x, y: resolved.y };
      break;
    }

    case 'box': {
      const x = resolved.x;
      const y = resolved.y;
      const w = resolved.width;
      const h = resolved.height;

      ctx.strokeStyle = ann.color || '#059669'; // Emerald box
      ctx.lineWidth = ann.lineWidth || 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const perimeter = 2 * (w + h);
      const drawDist = perimeter * progress;

      ctx.beginPath();
      ctx.moveTo(x, y);

      if (drawDist > 0) {
        const topW = Math.min(w, drawDist);
        ctx.lineTo(x + topW, y);
      }
      if (drawDist > w) {
        const rightH = Math.min(h, drawDist - w);
        ctx.lineTo(x + w, y + rightH);
      }
      if (drawDist > w + h) {
        const bottomW = Math.min(w, drawDist - w - h);
        ctx.lineTo(x + w - bottomW, y + h);
      }
      if (drawDist > 2 * w + h) {
        const leftH = Math.min(h, drawDist - 2 * w - h);
        ctx.lineTo(x, y + h - leftH);
      }
      ctx.stroke();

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
      const annX = resolved.x;
      const annY = resolved.y;
      const maxWidth = Math.max(300, 1840 - annX);
      const textToDraw = cleanMathText(String(ann.text ?? ann.title ?? ''));

      const layout = layoutMap && layoutMap[ann.id];
      const effFontSize = layout?.fontSize || ann.fontSize || 26;
      const { lines, fontSize, lineHeight } = (layout && layout.lines)
        ? { lines: layout.lines, fontSize: effFontSize, lineHeight: layout.lineHeight }
        : wrapAndMeasureText(ctx, textToDraw, maxWidth, effFontSize);

      ctx.font = `${ann.fontWeight || '700'} ${fontSize}px ${ann.fontFamily || 'Kalam'}, cursive, sans-serif`;
      ctx.fillStyle = ann.color || '#1E3A8A';
      ctx.textBaseline = 'middle';

      const lineCount = lines.length;
      const totalChars = lines.reduce((acc, l) => acc + l.length, 0) || 1;
      const charsToReveal = Math.floor(progress * totalChars);

      let activeTip = { x: annX, y: annY };
      let charsCounted = 0;

      for (let i = 0; i < lineCount; i++) {
        const line = lines[i];
        const lineY = annY + i * lineHeight;
        const lineChars = line.length;

        if (charsToReveal >= charsCounted + lineChars) {
          // Entire line has been written
          ctx.fillText(line, annX, lineY);
          if (i === lineCount - 1 && charsToReveal >= totalChars) {
            activeTip = { x: annX + ctx.measureText(line).width, y: lineY };
          }
        } else if (charsToReveal > charsCounted) {
          // Currently writing this line character-by-character
          const revealedInLine = charsToReveal - charsCounted;
          const visibleText = line.substring(0, revealedInLine);
          ctx.fillText(visibleText, annX, lineY);
          const subWidth = ctx.measureText(visibleText).width;
          activeTip = { x: annX + subWidth, y: lineY };
        }
        charsCounted += lineChars;
      }

      penTip = activeTip;
      break;
    }

    case 'circle': {
      ctx.strokeStyle = ann.color || '#16A34A';
      ctx.lineWidth = ann.lineWidth || 4.5;
      ctx.lineCap = 'round';

      const radiusX = Math.max(40, resolved.radiusX || 85);
      const radiusY = Math.max(16, resolved.radiusY || 42);

      const currentAngle = progress * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        resolved.x,
        resolved.y,
        radiusX,
        radiusY,
        0, // Clean upright horizontal oval: strictly 0 rotation
        0,
        currentAngle
      );
      ctx.stroke();

      const cos = Math.cos(currentAngle);
      const sin = Math.sin(currentAngle);
      penTip = {
        x: resolved.x + radiusX * cos,
        y: resolved.y + radiusY * sin
      };
      break;
    }

    case 'arrow': {
      ctx.strokeStyle = ann.color || '#16A34A';
      ctx.fillStyle = ann.color || '#16A34A';
      ctx.lineWidth = ann.width || 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const startX = typeof ann.fromX === 'number' ? ann.fromX : (Number(resolved.x) || 1040);
      const startY = typeof ann.fromY === 'number' ? ann.fromY : (Number(resolved.y) || 300);
      const endX = typeof ann.toX === 'number' ? ann.toX : (startX + (Number(resolved.width) || 120));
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
    drawSelectionBox(ctx, ann, resolved);
  }

  ctx.restore();
  return penTip;
}

/**
 * Draws edit bounds & drag handles around an annotation
 */
function drawSelectionBox(ctx, ann, resolved = null) {
  ctx.save();
  ctx.strokeStyle = '#6366F1';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);

  const r = resolved || ann;
  let x = r.x || 0;
  let y = r.y || 0;
  let w = r.width || 100;
  let h = r.height || 40;

  if (ann.type === 'write') {
    w = 400;
    h = (ann.fontSize || 32) * 1.5;
    y -= h / 2;
  } else if (ann.type === 'circle') {
    const rx = Math.max(40, r.radiusX || 85);
    const ry = Math.max(16, r.radiusY || 42);
    w = rx * 2;
    h = ry * 2;
    x -= rx;
    y -= ry;
  } else if (ann.type === 'arrow') {
    x = Math.min(ann.fromX || x, ann.toX || x + w) - 10;
    y = Math.min(ann.fromY || y, ann.toY || y + h) - 10;
    w = Math.abs((ann.toX || x + w) - (ann.fromX || x)) + 20;
    h = Math.abs((ann.toY || y + h) - (ann.fromY || y)) + 20;
  } else if (ann.type === 'diagram_motion' || ann.type === 'diagram') {
    w = r.width || 640;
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
export function calculateLaserPosition(annotations = [], currentTime, imageRect = null, layoutMap = null, isDefaultDemo = false) {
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
      pos: getAnnotationPenTip(activeAnn, progress, imageRect, layoutMap, isDefaultDemo),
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

    const prevTip = getAnnotationPenTip(prev, 1, imageRect, layoutMap, isDefaultDemo);
    const nextStartTip = getAnnotationPenTip(next, 0, imageRect, layoutMap, isDefaultDemo);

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
    const tip = getAnnotationPenTip(prev, 1, imageRect, layoutMap, isDefaultDemo);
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
    const tip = getAnnotationPenTip(next, 0, imageRect, layoutMap, isDefaultDemo);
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
function getAnnotationPenTip(ann, t, imageRect = null, layoutMap = null, isDefaultDemo = false) {
  const resolved = resolveAnnotationCoords(ann, imageRect, layoutMap, isDefaultDemo);
  const x = resolved.x;
  const y = resolved.y;
  const w = resolved.width || 100;
  const h = resolved.height || 40;

  switch (ann.type) {
    case 'highlight':
      return { x: x + w * t, y: y + h / 2 };
    case 'underline':
      return { x: x + w * t, y: y };
    case 'diagram':
    case 'diagram_motion': {
      const startX = x || 1040;
      const trackY = y || 250;
      const totalWidth = w || 640;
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
      const perimeter = 2 * (w + h);
      const drawDist = perimeter * t;
      if (drawDist <= w) return { x: x + drawDist, y: y };
      if (drawDist <= w + h) return { x: x + w, y: y + (drawDist - w) };
      if (drawDist <= 2 * w + h) return { x: x + w - (drawDist - w - h), y: y + h };
      return { x: x, y: y + h - (drawDist - 2 * w - h) };
    }
    case 'write': {
      const layout = layoutMap && layoutMap[ann.id];
      const lines = layout?.lines || resolved.lines || [ann.text || ''];
      const totalChars = lines.reduce((acc, l) => acc + l.length, 0) || (ann.text || '').length || 1;
      const currentChars = Math.floor(totalChars * t);
      const fontSize = layout?.fontSize || resolved.fontSize || ann.fontSize || 28;
      const lineHeight = layout?.lineHeight || resolved.lineHeight || Math.round(fontSize * 1.35);

      let charsCounted = 0;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineChars = line.length;
        if (currentChars <= charsCounted + lineChars || i === lines.length - 1) {
          const charsInThisLine = Math.max(0, currentChars - charsCounted);
          const lineY = y + i * lineHeight;
          const charWidth = fontSize * 0.48;
          return { x: x + charsInThisLine * charWidth, y: lineY };
        }
        charsCounted += lineChars;
      }
      return { x: x + w * t, y: y };
    }
    case 'circle': {
      const rx = Math.max(40, resolved.radiusX || 85);
      const ry = Math.max(16, resolved.radiusY || 42);
      const angle = t * Math.PI * 2;
      return {
        x: x + rx * Math.cos(angle),
        y: y + ry * Math.sin(angle)
      };
    }
    case 'arrow': {
      const startX = typeof ann.fromX === 'number' ? ann.fromX : (Number(x) || 1040);
      const startY = typeof ann.fromY === 'number' ? ann.fromY : (Number(y) || 300);
      const endX = typeof ann.toX === 'number' ? ann.toX : (startX + (Number(w) || 120));
      const endY = typeof ann.toY === 'number' ? ann.toY : startY;
      const ctrlX = typeof ann.controlX === 'number' ? ann.controlX : (startX + endX) / 2;
      const ctrlY = typeof ann.controlY === 'number' ? ann.controlY : (startY + endY) / 2;
      const px = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * ctrlX + t * t * endX;
      const py = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * ctrlY + t * t * endY;
      return { x: px, y: py };
    }
    case 'line': {
      const x1 = resolved.x1 || ann.x1 || x;
      const y1 = resolved.y1 || ann.y1 || y;
      const x2 = resolved.x2 || ann.x2 || (x + w);
      const y2 = resolved.y2 || ann.y2 || y;
      return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t };
    }
    default:
      return { x: x || 100, y: y || 100 };
  }
}
