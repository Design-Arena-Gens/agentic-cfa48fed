'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import styles from './page.module.css';

const PASSPORT_WIDTH_MM = 35;
const PASSPORT_HEIGHT_MM = 45;
const MM_TO_PX = 3.7795275591; // 96 DPI conversion
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

export default function Home() {
  const [image, setImage] = useState<string | null>(null);
  const [rotation, setRotation] = useState(0);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [crop, setCrop] = useState({ x: 0, y: 0, width: 100, height: 100 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showPreview, setShowPreview] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const cropRef = useRef<HTMLDivElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImage(event.target?.result as string);
        setRotation(0);
        setBrightness(100);
        setContrast(100);
        setCrop({ x: 25, y: 15, width: 50, height: 70 });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - crop.x, y: e.clientY - crop.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const container = cropRef.current?.parentElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    let newX = ((e.clientX - dragStart.x - rect.left) / rect.width) * 100;
    let newY = ((e.clientY - dragStart.y - rect.top) / rect.height) * 100;

    newX = Math.max(0, Math.min(newX, 100 - crop.width));
    newY = Math.max(0, Math.min(newY, 100 - crop.height));

    setCrop({ ...crop, x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mouseup', handleMouseUp as any);
      return () => document.removeEventListener('mouseup', handleMouseUp as any);
    }
  }, [isDragging]);

  const getCroppedImage = useCallback(async () => {
    if (!image || !imageRef.current) return null;

    const img = imageRef.current;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Calculate crop dimensions
    const scaleX = img.naturalWidth / img.width;
    const scaleY = img.naturalHeight / img.height;

    const cropX = (crop.x / 100) * img.width * scaleX;
    const cropY = (crop.y / 100) * img.height * scaleY;
    const cropWidth = (crop.width / 100) * img.width * scaleX;
    const cropHeight = (crop.height / 100) * img.height * scaleY;

    // Set canvas size to passport photo dimensions
    const passportWidth = PASSPORT_WIDTH_MM * MM_TO_PX;
    const passportHeight = PASSPORT_HEIGHT_MM * MM_TO_PX;

    canvas.width = passportWidth;
    canvas.height = passportHeight;

    // Apply rotation
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);

    // Apply filters
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

    // Draw cropped image
    ctx.drawImage(
      img,
      cropX,
      cropY,
      cropWidth,
      cropHeight,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return canvas.toDataURL('image/jpeg', 0.95);
  }, [image, crop, rotation, brightness, contrast]);

  const generateA4Layout = async () => {
    const croppedImage = await getCroppedImage();
    if (!croppedImage) return;

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // A4 dimensions at 300 DPI for print quality
    const dpi = 300;
    const mmToPx = dpi / 25.4;
    canvas.width = A4_WIDTH_MM * mmToPx;
    canvas.height = A4_HEIGHT_MM * mmToPx;

    // White background
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Load cropped image
    const img = new Image();
    img.src = croppedImage;

    await new Promise((resolve) => {
      img.onload = resolve;
    });

    const photoWidth = PASSPORT_WIDTH_MM * mmToPx;
    const photoHeight = PASSPORT_HEIGHT_MM * mmToPx;
    const margin = 10 * mmToPx;
    const spacing = 5 * mmToPx;

    // Calculate how many photos fit
    const cols = Math.floor((canvas.width - 2 * margin + spacing) / (photoWidth + spacing));
    const rows = Math.floor((canvas.height - 2 * margin + spacing) / (photoHeight + spacing));

    // Draw photos in grid
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = margin + col * (photoWidth + spacing);
        const y = margin + row * (photoHeight + spacing);

        ctx.drawImage(img, x, y, photoWidth, photoHeight);

        // Draw border
        ctx.strokeStyle = '#ddd';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, photoWidth, photoHeight);
      }
    }

    // Download
    const link = document.createElement('a');
    link.download = 'passport-photos-a4.jpg';
    link.href = canvas.toDataURL('image/jpeg', 0.95);
    link.click();
  };

  const downloadSingle = async () => {
    const croppedImage = await getCroppedImage();
    if (!croppedImage) return;

    const link = document.createElement('a');
    link.download = 'passport-photo.jpg';
    link.href = croppedImage;
    link.click();
  };

  const autoAlign = () => {
    // Center the crop area
    setCrop({
      x: (100 - crop.width) / 2,
      y: (100 - crop.height) / 2,
      width: crop.width,
      height: crop.height,
    });
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>📸 Passport Photo Editor</h1>
        <p>Create perfect passport photos with cropping, rotation & A4 print layout</p>
      </header>

      <main className={styles.main}>
        {!image ? (
          <div className={styles.upload}>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              id="fileInput"
              className={styles.fileInput}
            />
            <label htmlFor="fileInput" className={styles.uploadLabel}>
              <div className={styles.uploadIcon}>📁</div>
              <div className={styles.uploadText}>Click to upload your photo</div>
              <div className={styles.uploadHint}>JPG, PNG, or WEBP</div>
            </label>
          </div>
        ) : (
          <div className={styles.editor}>
            <div className={styles.editorPanel}>
              <div className={styles.imageContainer}>
                <div
                  className={styles.imageWrapper}
                  onMouseMove={handleMouseMove}
                >
                  <img
                    ref={imageRef}
                    src={image}
                    alt="Uploaded"
                    className={styles.image}
                    style={{
                      transform: `rotate(${rotation}deg)`,
                      filter: `brightness(${brightness}%) contrast(${contrast}%)`,
                    }}
                  />
                  <div
                    ref={cropRef}
                    className={styles.cropBox}
                    style={{
                      left: `${crop.x}%`,
                      top: `${crop.y}%`,
                      width: `${crop.width}%`,
                      height: `${crop.height}%`,
                    }}
                    onMouseDown={handleMouseDown}
                  >
                    <div className={styles.cropOverlay}>
                      <div className={styles.cropInfo}>
                        35mm × 45mm
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.controls}>
                <div className={styles.controlGroup}>
                  <label>🔄 Rotation: {rotation}°</label>
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    value={rotation}
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className={styles.slider}
                  />
                  <div className={styles.quickButtons}>
                    <button onClick={() => setRotation(r => r - 90)} className={styles.btnSmall}>-90°</button>
                    <button onClick={() => setRotation(0)} className={styles.btnSmall}>Reset</button>
                    <button onClick={() => setRotation(r => r + 90)} className={styles.btnSmall}>+90°</button>
                  </div>
                </div>

                <div className={styles.controlGroup}>
                  <label>☀️ Brightness: {brightness}%</label>
                  <input
                    type="range"
                    min="50"
                    max="150"
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className={styles.slider}
                  />
                </div>

                <div className={styles.controlGroup}>
                  <label>🎨 Contrast: {contrast}%</label>
                  <input
                    type="range"
                    min="50"
                    max="150"
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className={styles.slider}
                  />
                </div>

                <div className={styles.controlGroup}>
                  <label>📏 Crop Size</label>
                  <div className={styles.cropControls}>
                    <button onClick={() => setCrop({...crop, width: Math.min(crop.width + 5, 100)})} className={styles.btnSmall}>Width +</button>
                    <button onClick={() => setCrop({...crop, width: Math.max(crop.width - 5, 10)})} className={styles.btnSmall}>Width -</button>
                    <button onClick={() => setCrop({...crop, height: Math.min(crop.height + 5, 100)})} className={styles.btnSmall}>Height +</button>
                    <button onClick={() => setCrop({...crop, height: Math.max(crop.height - 5, 10)})} className={styles.btnSmall}>Height -</button>
                  </div>
                </div>

                <button onClick={autoAlign} className={styles.btnSecondary}>
                  🎯 Auto Align Center
                </button>
              </div>
            </div>

            <div className={styles.actions}>
              <button onClick={downloadSingle} className={styles.btnPrimary}>
                💾 Download Single Photo
              </button>
              <button onClick={generateA4Layout} className={styles.btnPrimary}>
                🖨️ Export A4 Print Layout
              </button>
              <button onClick={() => setImage(null)} className={styles.btnSecondary}>
                🔄 Upload New Photo
              </button>
            </div>
          </div>
        )}
      </main>

      <footer className={styles.footer}>
        <p>Passport Photo Editor • Standard Size: 35mm × 45mm</p>
      </footer>
    </div>
  );
}
