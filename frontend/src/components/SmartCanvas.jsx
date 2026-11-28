import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  drawDefaultSlide, 
  renderAnnotation, 
  calculateLaserPosition, 
  drawLaserPointer,
  computeDynamicLayout,
  resolveAnnotationCoords
} from '../utils/canvasRenderer';

export default function SmartCanvas({
  lesson,
  currentTime,
  isEditMode,
  selectedAnnotationId,
  onSelectAnnotation,
  onUpdateAnnotationCoordinates,
  backgroundImage = null,
  canvasRef: externalCanvasRef
}) {
  const internalCanvasRef = useRef(null);
  const canvasRef = externalCanvasRef || internalCanvasRef;
  const containerRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [dragTarget, setDragTarget] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [loadedBgImage, setLoadedBgImage] = useState(null);

  // Helper to calculate exact bounding box of uploaded image on left panel
  const getImageRect = useCallback((img) => {
    if (!img) return null;
    const imgRatio = (img.width && img.height) 
      ? (img.width / img.height) 
      : (16 / 9);
    let drawW = 900;
    let drawH = drawW / imgRatio;
    if (drawH > 960) {
      drawH = 960;
      drawW = drawH * imgRatio;
    }
    const drawX = 40 + Math.max(0, (900 - drawW) / 2);
    const drawY = (CANVAS_HEIGHT - drawH) / 2;
    return { x: drawX, y: drawY, width: drawW, height: drawH };
  }, []);

  // Load custom user image if present (with crossOrigin='anonymous' ONLY for http(s) URLs)
  useEffect(() => {
    const targetUrl = backgroundImage || (!lesson?.isDefaultDemo ? (lesson?.imageUrl || lesson?.imageDataUrl) : null);

    if (targetUrl) {
      const img = new Image();
      // Only set crossOrigin='anonymous' when targetUrl starts with http/https
      // NEVER set crossOrigin on blob: or data: URLs to avoid silent load failures in browsers!
      if (typeof targetUrl === 'string' && (targetUrl.startsWith('http://') || targetUrl.startsWith('https://'))) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        setLoadedBgImage(img);
      };
      img.onerror = (e) => {
        console.error('Slide image failed to load:', targetUrl, e);
        if (lesson?.imageDataUrl && targetUrl !== lesson.imageDataUrl) {
          console.log('[SmartCanvas] Falling back to MongoDB base64 imageDataUrl...');
          const fallbackImg = new Image();
          fallbackImg.onload = () => setLoadedBgImage(fallbackImg);
          fallbackImg.onerror = () => setLoadedBgImage(null);
          fallbackImg.src = lesson.imageDataUrl;
        } else {
          setLoadedBgImage(null);
        }
      };
      img.src = targetUrl;
    } else {
      setLoadedBgImage(null);
    }
  }, [backgroundImage, lesson?.imageUrl, lesson?.imageDataUrl, lesson?.isDefaultDemo]);

  // Convert client mouse coordinates to 1920x1080 canvas coordinates
  const getCanvasCoordinates = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  }, [canvasRef]);

  // Main 60fps render cycle
  const renderFrame = useCallback((time) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Reset transform
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    let imageRect = null;

    // 1. Draw Slide Background
    if (loadedBgImage) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      imageRect = getImageRect(loadedBgImage);
      if (imageRect) {
        ctx.drawImage(loadedBgImage, imageRect.x, imageRect.y, imageRect.width, imageRect.height);
      }

      // Vertical divider
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(960, 60);
      ctx.lineTo(960, 1020);
      ctx.stroke();
      ctx.setLineDash([]);

      // Right half header
      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText('Live Solution & SmartBoard Steps', 1020, 105);
    } else if (lesson?.isDefaultDemo) {
      drawDefaultSlide(ctx, lesson);
    } else {
      // Safe placeholder while custom uploaded image is loading
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.moveTo(960, 60);
      ctx.lineTo(960, 1020);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '600 24px Inter, sans-serif';
      ctx.fillStyle = '#64748B';
      ctx.fillText(lesson?.title || 'Custom Question Slide', 140, 150);

      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillStyle = '#0F172A';
      ctx.fillText('Live Solution & SmartBoard Steps', 1020, 105);
    }

    // 2. Precompute dynamic right-panel layout
    const annotations = lesson?.annotations || lesson?.actions || [];
    const isDefaultDemo = !!lesson?.isDefaultDemo;
    const layoutMap = computeDynamicLayout(ctx, annotations, isDefaultDemo);

    // 3. Render all annotations up to currentTime
    annotations.forEach((ann) => {
      if (!ann) return;
      const isSelected = isEditMode && ann.id === selectedAnnotationId;
      renderAnnotation(ctx, ann, time, isSelected, imageRect, layoutMap, isDefaultDemo);
    });

    // 4. Render Glowing Red Laser Pointer
    const { pos, isDrawing } = calculateLaserPosition(annotations, time, imageRect, layoutMap, isDefaultDemo);
    if (pos) {
      drawLaserPointer(ctx, pos.x, pos.y, isDrawing);
    }
  }, [lesson, loadedBgImage, isEditMode, selectedAnnotationId, canvasRef, getImageRect]);

  // Trigger render on currentTime update
  useEffect(() => {
    renderFrame(currentTime);
  }, [currentTime, renderFrame]);

  // Hit test for annotations in edit mode
  const findAnnotationAt = (x, y) => {
    const annotations = lesson?.annotations || lesson?.actions || [];
    const isDefaultDemo = !!lesson?.isDefaultDemo;
    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    const imageRect = getImageRect(loadedBgImage);
    const layoutMap = ctx ? computeDynamicLayout(ctx, annotations, isDefaultDemo) : new Map();

    // Search in reverse so top-most is selected first
    for (let i = annotations.length - 1; i >= 0; i--) {
      const ann = annotations[i];
      const r = resolveAnnotationCoords(ann, imageRect, layoutMap, isDefaultDemo);
      let hit = false;

      if (ann.type === 'write') {
        const h = (r.fontSize || ann.fontSize || 28) * 1.5;
        const w = r.width || ((ann.text?.length || 10) * 18);
        hit = x >= r.x - 10 && x <= r.x + w + 10 && y >= r.y - h && y <= r.y + h;
      } else if (ann.type === 'highlight' || ann.type === 'underline') {
        hit = x >= r.x - 10 && x <= r.x + (r.width || 200) + 10 && 
              y >= r.y - 15 && y <= r.y + (r.height || 40) + 15;
      } else if (ann.type === 'circle') {
        const rx = r.radiusX || 80;
        const ry = r.radiusY || 40;
        const dx = (x - r.x) / rx;
        const dy = (y - r.y) / ry;
        hit = (dx * dx + dy * dy) <= 1.3;
      } else if (ann.type === 'arrow') {
        const minX = Math.min(ann.fromX || r.x, ann.toX || r.x + 100) - 20;
        const maxX = Math.max(ann.fromX || r.x, ann.toX || r.x + 100) + 20;
        const minY = Math.min(ann.fromY || r.y, ann.toY || r.y) - 20;
        const maxY = Math.max(ann.fromY || r.y, ann.toY || r.y) + 20;
        hit = x >= minX && x <= maxX && y >= minY && y <= maxY;
      } else if (ann.type === 'diagram_motion') {
        hit = x >= r.x - 20 && x <= r.x + (r.width || 640) + 20 && y >= r.y - 40 && y <= r.y + 60;
      } else if (ann.type === 'box') {
        hit = x >= r.x - 10 && x <= r.x + (r.width || 200) + 10 && y >= r.y - 10 && y <= r.y + (r.height || 60) + 10;
      }

      if (hit) return ann;
    }
    return null;
  };

  // Mouse interaction handlers for Drag-to-Adjust in Edit Mode
  const handleMouseDown = (e) => {
    if (!isEditMode) return;
    const { x, y } = getCanvasCoordinates(e);
    const hitAnn = findAnnotationAt(x, y);

    if (hitAnn) {
      setIsDragging(true);
      setDragTarget(hitAnn);
      onSelectAnnotation(hitAnn.id);

      const imageRect = getImageRect(loadedBgImage);
      const isDefaultDemo = !!lesson?.isDefaultDemo;
      const isImageSide = !isDefaultDemo && imageRect && (
        hitAnn.type === 'highlight' || 
        hitAnn.type === 'underline' || 
        hitAnn.type === 'circle' || 
        ((hitAnn.xNorm || hitAnn.x || 0) < 500 && (hitAnn.phase === 1 || !hitAnn.phase))
      );

      const initNormX = (typeof hitAnn.xNorm === 'number' && hitAnn.xNorm <= 1000)
        ? hitAnn.xNorm
        : (typeof hitAnn.x === 'number' && hitAnn.x <= 1000
          ? hitAnn.x
          : ((hitAnn.x || 0) / CANVAS_WIDTH) * 1000);

      const initNormY = (typeof hitAnn.yNorm === 'number' && hitAnn.yNorm <= 1000)
        ? hitAnn.yNorm
        : (typeof hitAnn.y === 'number' && hitAnn.y <= 1000
          ? hitAnn.y
          : ((hitAnn.y || 0) / CANVAS_HEIGHT) * 1000);

      setDragOffset({
        startX: x,
        startY: y,
        isImageSide,
        imageRect,
        initNormX,
        initNormY,
        canvasX: hitAnn.x || 1040,
        canvasY: typeof hitAnn.customY === 'number' ? hitAnn.customY : (hitAnn.y || 250),
        initialAnn: { ...hitAnn }
      });
    } else {
      onSelectAnnotation(null);
    }
  };

  const handleMouseMove = (e) => {
    if (!isEditMode) return;
    const { x, y } = getCanvasCoordinates(e);

    if (isDragging && dragTarget && dragOffset) {
      const dx = x - dragOffset.startX;
      const dy = y - dragOffset.startY;

      if (dragOffset.isImageSide && dragOffset.imageRect) {
        // Delta converted back to [0..1000] relative to imageRect width & height (1:1 cursor tracking)
        const imgW = dragOffset.imageRect.width || 900;
        const imgH = dragOffset.imageRect.height || 960;
        const deltaNormX = (dx / imgW) * 1000;
        const deltaNormY = (dy / imgH) * 1000;

        const newNormX = Math.max(0, Math.min(960, Math.round(dragOffset.initNormX + deltaNormX)));
        const newNormY = Math.max(0, Math.min(960, Math.round(dragOffset.initNormY + deltaNormY)));

        onUpdateAnnotationCoordinates(dragTarget.id, {
          xNorm: newNormX,
          yNorm: newNormY,
          x: newNormX,
          y: newNormY
        });
      } else if (dragTarget.type === 'arrow') {
        onUpdateAnnotationCoordinates(dragTarget.id, {
          fromX: Math.round((dragOffset.initialAnn.fromX || 1040) + dx),
          fromY: Math.round((dragOffset.initialAnn.fromY || 300) + dy),
          toX: Math.round((dragOffset.initialAnn.toX || 1160) + dx),
          toY: Math.round((dragOffset.initialAnn.toY || 300) + dy),
          controlX: dragOffset.initialAnn.controlX ? Math.round(dragOffset.initialAnn.controlX + dx) : undefined,
          controlY: dragOffset.initialAnn.controlY ? Math.round(dragOffset.initialAnn.controlY + dy) : undefined
        });
      } else {
        // Right-panel solution side or default demo
        const newX = Math.round(dragOffset.canvasX + dx);
        const newY = Math.round(dragOffset.canvasY + dy);

        onUpdateAnnotationCoordinates(dragTarget.id, {
          x: newX,
          y: newY,
          customY: newY
        });
      }
      renderFrame(currentTime);
    } else {
      // Update cursor based on hover
      const hoverAnn = findAnnotationAt(x, y);
      if (canvasRef.current) {
        canvasRef.current.style.cursor = hoverAnn ? 'grab' : 'crosshair';
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragTarget(null);
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full max-w-[1280px] aspect-[16/9] mx-auto rounded-2xl overflow-hidden shadow-2xl shadow-black/60 border border-slate-700/60 bg-white"
    >
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`w-full h-full block select-none ${
          isEditMode ? 'cursor-crosshair' : 'cursor-default'
        }`}
      />

      {/* Edit Mode Overlay Badge */}
      {isEditMode && (
        <div className="absolute top-4 right-4 pointer-events-none bg-indigo-600/90 text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-sm border border-indigo-400 flex items-center gap-1.5 animate-pulse">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Edit Mode: Click & Drag Annotations</span>
        </div>
      )}
    </div>
  );
}
