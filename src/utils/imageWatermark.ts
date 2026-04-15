/**
 * Add watermark text to an image file
 * Places the text above the seal/signature area (lower portion of image)
 */
export async function addWatermarkToImage(
  imageFile: File,
  watermarkText: string
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) {
      reject(new Error('Could not get canvas context'));
      return;
    }
    
    img.onload = () => {
      // Set canvas size to match image
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Draw original image
      ctx.drawImage(img, 0, 0);
      
      // Calculate watermark position (above seal/signature area - roughly 15-20% from bottom)
      const watermarkY = img.height * 0.80; // 80% from top = 20% from bottom
      const padding = 20;
      
      // Create semi-transparent background for text
      const fontSize = Math.max(16, Math.min(img.width / 25, 28));
      ctx.font = `bold ${fontSize}px 'Noto Sans Devanagari', sans-serif`;
      
      const lines = watermarkText.split('\n');
      const lineHeight = fontSize * 1.3;
      const maxWidth = lines.reduce((max, line) => {
        const metrics = ctx.measureText(line);
        return Math.max(max, metrics.width);
      }, 0);
      
      const boxHeight = lines.length * lineHeight + padding;
      const boxWidth = maxWidth + padding * 2;
      const boxX = (img.width - boxWidth) / 2;
      const boxY = watermarkY - boxHeight / 2;
      
      // Draw background rectangle
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(boxX, boxY, boxWidth, boxHeight);
      
      // Draw border
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(boxX, boxY, boxWidth, boxHeight);
      
      // Draw text
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      lines.forEach((line, index) => {
        const textY = boxY + padding / 2 + (index + 0.5) * lineHeight;
        ctx.fillText(line, img.width / 2, textY);
      });
      
      // Convert canvas to blob
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Could not create blob from canvas'));
          }
        },
        'image/jpeg',
        0.9
      );
    };
    
    img.onerror = () => {
      reject(new Error('Could not load image'));
    };
    
    // Load image from file
    const reader = new FileReader();
    reader.onload = (e) => {
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      reject(new Error('Could not read file'));
    };
    reader.readAsDataURL(imageFile);
  });
}

/**
 * Format date for watermark display
 */
export function formatWatermarkDate(date: Date): string {
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}
