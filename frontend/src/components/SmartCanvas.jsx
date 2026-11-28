import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  drawDefaultSlide, 
  renderAnnotation, 
  calculateLaserPosition, 
  drawLaserPointer 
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

  // Load custom user image if present (with crossOrigin='anonymous' to prevent tainted canvas)
  useEffect(() => {
    const targetUrl = backgroundImage || (!lesson?.isDefaultDemo ? lesson?.imageUrl : null);

    if (targetUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // Essential: prevents canvas tainting during video export!
      img.onload = () => {
        setLoadedBgImage(img);
      };
      img.onerror = (e) => {
        console.warn('Could not load custom background image, falling back to default slide:', e);
        setLoadedBgImage(null);
      };
      img.src = targetUrl;
    } else {
      setLoadedBgImage(null);
    }
  }, [backgroundImage, lesson?.imageUrl, lesson?.isDefaultDemo]);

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

    // 1. Draw Slide Background
    if (loadedBgImage) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      
      // Draw uploaded image on left half or full width
      const imgRatio = (loadedBgImage.width && loadedBgImage.height) 
        ? (loadedBgImage.width / loadedBgImage.height) 
        : (16 / 9);
      let drawW = 920;
      let drawH = drawW / imgRatio;
      if (drawH > 960) {
        drawH = 960;
        drawW = drawH * imgRatio;
      }
      ctx.drawImage(loadedBgImage, 40, (CANVAS_HEIGHT - drawH) / 2, drawW, drawH);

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
      ctx.fillText('Live Solution & SmartBoard Steps', 1020, 120);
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
      ctx.fillText('Live Solution & SmartBoard Steps', 1020, 120);
    }

    // 2. Render all annotations up to currentTime
    const annotations = lesson?.annotations || lesson?.actions || [];
    annotations.forEach((ann) => {
      if (!ann) return;
      const isSelected = isEditMode && ann.id === selectedAnnotationId;
      renderAnnotation(ctx, ann, time, isSelected);
    });

    // 3. Render Glowing Red Laser Pointer
    const { pos, isDrawing } = calculateLaserPosition(annotations, time);
    if (pos) {
      drawLaserPointer(ctx, pos.x, pos.y, isDrawing);
    }
  }, [lesson, loadedBgImage, isEditMode, selectedAnnotationId, canvasRef]);

  // Trigger render on currentTime update
  useEffect(() => {
    renderFrame(currentTime);
  }, [currentTime, renderFrame]);

  // Hit test for annotations in edit mode
  const findAnnotationAt = (x, y) => {
    const annotations = lesson?.annotations || lesson?.actions || [];
    // Search in reverse so top-most is selected first
    for (let i = annotations.length - 1; i >= 0; i--) {
      const ann = annotations[i];
      let hit = false;

      if (ann.type === 'write') {
        const h = (ann.fontSize || 32) * 1.5;
        const w = (ann.text?.length || 10) * 22;
        hit = x >= ann.x - 10 && x <= ann.x + w + 10 && y >= ann.y - h && y <= ann.y + h;
      } else if (ann.type === 'highlight' || ann.type === 'underline') {
        hit = x >= ann.x - 10 && x <= ann.x + (ann.width || 200) + 10 && 
              y >= ann.y - 15 && y <= ann.y + (ann.height || 40) + 15;
      } else if (ann.type === 'circle') {
        const rx = ann.radiusX || 80;
        const ry = ann.radiusY || 40;
        const dx = (x - ann.x) / rx;
        const dy = (y - ann.y) / ry;
        hit = (dx * dx + dy * dy) <= 1.3;
      } else if (ann.type === 'arrow') {
        const minX = Math.min(ann.fromX, ann.toX) - 20;
        const maxX = Math.max(ann.fromX, ann.toX) + 20;
        const minY = Math.min(ann.fromY, ann.toY) - 20;
        const maxY = Math.max(ann.fromY, ann.toY) + 20;
        hit = x >= minX && x <= maxX && y >= minY && y <= maxY;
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

      if (hitAnn.type === 'arrow') {
        setDragOffset({
          offsetX1: x - hitAnn.fromX,
          offsetY1: y - hitAnn.fromY,
          offsetX2: x - hitAnn.toX,
          offsetY2: y - hitAnn.toY
        });
      } else {
        setDragOffset({
          x: x - hitAnn.x,
          y: y - hitAnn.y
        });
      }
    } else {
      onSelectAnnotation(null);
    }
  };

  const handleMouseMove = (e) => {
    if (!isEditMode) return;
    const { x, y } = getCanvasCoordinates(e);

    if (isDragging && dragTarget) {
      if (dragTarget.type === 'arrow') {
        const dx = x - dragOffset.offsetX1 - dragTarget.fromX;
        const dy = y - dragOffset.offsetY1 - dragTarget.fromY;
        onUpdateAnnotationCoordinates(dragTarget.id, {
          fromX: Math.round(dragTarget.fromX + dx),
          fromY: Math.round(dragTarget.fromY + dy),
          toX: Math.round(dragTarget.toX + dx),
          toY: Math.round(dragTarget.toY + dy),
          controlX: dragTarget.controlX ? Math.round(dragTarget.controlX + dx) : undefined,
          controlY: dragTarget.controlY ? Math.round(dragTarget.controlY + dy) : undefined
        });
      } else {
        onUpdateAnnotationCoordinates(dragTarget.id, {
          x: Math.round(x - dragOffset.x),
          y: Math.round(y - dragOffset.y)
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
