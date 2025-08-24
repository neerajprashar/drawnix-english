interface ImageViewerOptions {
  zoomStep?: number;
  minZoom?: number;
  maxZoom?: number;
  enableKeyboard?: boolean;
}

interface ImageState {
  zoom: number;
  x: number;
  y: number;
  isDragging: boolean;
  dragStartX: number;
  dragStartY: number;
  imageStartX: number;
  imageStartY: number;
}

export class ImageViewer {
  private options: Required<ImageViewerOptions>;
  private overlay: HTMLDivElement | null = null;
  private imageContainer: HTMLDivElement | null = null;
  private image: HTMLImageElement | null = null;
  private closeButton: HTMLDivElement | null = null;
  private controlsContainer: HTMLDivElement | null = null;
  private delegationHandler: ((e: Event) => void) | null = null;
  private dragHandler: ((e: MouseEvent) => void) | null = null;
  private mouseUpHandler: (() => void) | null = null;
  private animationFrameId: number | null = null;
  private pendingUpdate = false;
  private state: ImageState = {
    zoom: 1,
    x: 0,
    y: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    imageStartX: 0,
    imageStartY: 0,
  };

  constructor(options: ImageViewerOptions = {}) {
    this.options = {
      zoomStep: options.zoomStep || 0.2,
      minZoom: options.minZoom || 0.1,
      maxZoom: options.maxZoom || 5,
      enableKeyboard: options.enableKeyboard !== false,
    };

    this.addStyles();
    this.bindEvents();
  }

  // Open image viewer
  open(src: string, alt = ''): void {
    this.createOverlay();
    this.createImage(src, alt);
    this.resetState();
    document.body.style.overflow = 'hidden';
  }

  // Close image viewer
  close(): void {
    if (this.overlay) {
      // Clean up drag event listeners
      this.cleanupDragEvents();
      
      // Clean up global event listeners
      document.removeEventListener('mousemove', this.delegationHandler!);
      document.removeEventListener('mouseup', this.delegationHandler!);
      document.removeEventListener('keydown', this.delegationHandler!);
      document.removeEventListener('wheel', this.delegationHandler!);
      
      // Cancel animation frame
      if (this.animationFrameId) {
        cancelAnimationFrame(this.animationFrameId);
        this.animationFrameId = null;
      }
      
      document.body.removeChild(this.overlay);
      this.overlay = null;
      this.image = null;
      this.imageContainer = null;
      this.closeButton = null;
      this.controlsContainer = null;
      this.delegationHandler = null;
      this.dragHandler = null;
      this.mouseUpHandler = null;
      this.pendingUpdate = false;
    }
    document.body.style.overflow = '';
  }

  // Create overlay
  private createOverlay(): void {
    this.overlay = document.createElement('div');
    this.overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(45, 45, 45, 0.95);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 9999;
      cursor: grab;
    `;

    // Click overlay to close
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        this.close();
      }
    });

    this.createCloseButton();
    this.createControls();
    document.body.appendChild(this.overlay);
  }

  // Create close button
  private createCloseButton(): void {
    this.closeButton = document.createElement('div');
    this.closeButton.innerHTML = '×';
    this.closeButton.className = 'image-viewer-close-btn';
    this.closeButton.addEventListener('click', () => this.close());
    this.overlay!.appendChild(this.closeButton);
  }

  // Create control buttons
  private createControls(): void {
    this.controlsContainer = document.createElement('div');
    this.controlsContainer.style.cssText = `
      position: absolute;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 10px;
      z-index: 10001;
    `;

    this.addStyles();

    // Zoom in button
    const zoomInBtn = document.createElement('button');
    zoomInBtn.innerHTML = '+';
    zoomInBtn.className = 'image-viewer-control-btn';
    zoomInBtn.addEventListener('click', () => this.zoomIn());

    // Zoom out button
    const zoomOutBtn = document.createElement('button');
    zoomOutBtn.innerHTML = '-';
    zoomOutBtn.className = 'image-viewer-control-btn';
    zoomOutBtn.addEventListener('click', () => this.zoomOut());

    // Reset button
    const resetBtn = document.createElement('button');
    resetBtn.innerHTML = '⌂';
    resetBtn.className = 'image-viewer-control-btn';
    resetBtn.addEventListener('click', () => this.resetState());

    this.controlsContainer.appendChild(zoomOutBtn);
    this.controlsContainer.appendChild(resetBtn);
    this.controlsContainer.appendChild(zoomInBtn);
    this.overlay!.appendChild(this.controlsContainer);
  }

  // Create image element
  private  createImage(src: string, alt: string): void {
    this.imageContainer = document.createElement('div');
    this.imageContainer.style.cssText = `
      position: relative;
      cursor: grab;
      display: flex;
      align-items: center;
      justify-content: center;
      max-width: calc(100vw - 80px);
      max-height: calc(100vh - 160px);
    `;

    this.image = document.createElement('img');
    this.image.src = src;
    this.image.alt = alt;
    this.image.style.cssText = `
      max-width: calc(100vw - 80px);
      max-height: calc(100vh - 160px);
      width: auto;
      height: auto;
      display: block;
      user-select: none;
      pointer-events: none;
      object-fit: contain;
    `;

    this.imageContainer.appendChild(this.image);
    this.overlay!.appendChild(this.imageContainer);

    // Bind drag events
    this.bindDragEvents();
  }

  // Bind drag events
  private bindDragEvents(): void {
    if (!this.imageContainer) return;

    // Optimized drag handler using requestAnimationFrame
    this.dragHandler = (e: MouseEvent) => {
      if (!this.state.isDragging) return;

      const deltaX = e.clientX - this.state.dragStartX;
      const deltaY = e.clientY - this.state.dragStartY;

      this.state.x = this.state.imageStartX + deltaX;
      this.state.y = this.state.imageStartY + deltaY;

      // Optimize rendering using requestAnimationFrame
      if (!this.pendingUpdate) {
        this.pendingUpdate = true;
        this.animationFrameId = requestAnimationFrame(() => {
          this.updateImageTransform();
          this.pendingUpdate = false;
        });
      }
    };

    this.mouseUpHandler = () => {
      if (this.state.isDragging) {
        this.state.isDragging = false;
        if (this.imageContainer) {
          this.imageContainer.style.cursor = 'grab';
        }
        if (this.overlay) {
          this.overlay.style.cursor = 'grab';
        }
        this.cleanupDragEvents();
      }
    };

    this.imageContainer.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.state.isDragging = true;
      this.state.dragStartX = e.clientX;
      this.state.dragStartY = e.clientY;
      this.state.imageStartX = this.state.x;
      this.state.imageStartY = this.state.y;

      if (this.imageContainer) {
        this.imageContainer.style.cursor = 'grabbing';
      }
      if (this.overlay) {
        this.overlay.style.cursor = 'grabbing';
      }

      // Add event listeners
      if (this.dragHandler && this.mouseUpHandler) {
        document.addEventListener('mousemove', this.dragHandler, { passive: true });
        document.addEventListener('mouseup', this.mouseUpHandler, { once: true });
      }
    });
  }

  // Clean up drag event listeners
  private cleanupDragEvents(): void {
    if (this.dragHandler) {
      document.removeEventListener('mousemove', this.dragHandler);
    }
    if (this.mouseUpHandler) {
      document.removeEventListener('mouseup', this.mouseUpHandler);
    }
  }

  // Bind global events
  private bindEvents(): void {
    this.delegationHandler = (e: Event) => {
      if (!this.overlay) return;

      if (e.type === 'keydown' && this.options.enableKeyboard) {
        const keyboardEvent = e as KeyboardEvent;
        switch (keyboardEvent.key) {
          case 'Escape':
            this.close();
            break;
          case '+':
          case '=':
            keyboardEvent.preventDefault();
            this.zoomIn();
            break;
          case '-':
            keyboardEvent.preventDefault();
            this.zoomOut();
            break;
          case '0':
            keyboardEvent.preventDefault();
            this.resetState();
            break;
        }
      } else if (e.type === 'wheel') {
        const wheelEvent = e as WheelEvent;
        wheelEvent.preventDefault();
        if (wheelEvent.deltaY < 0) {
          this.zoomIn();
        } else {
          this.zoomOut();
        }
      }
    };

    document.addEventListener('keydown', this.delegationHandler);
    document.addEventListener('wheel', this.delegationHandler, {
      passive: false,
    });
  }

  // Zoom in
  private zoomIn(): void {
    this.state.zoom = Math.min(
      this.state.zoom + this.options.zoomStep,
      this.options.maxZoom
    );
    this.updateImageTransform();
  }

  // Zoom out
  private zoomOut(): void {
    this.state.zoom = Math.max(
      this.state.zoom - this.options.zoomStep,
      this.options.minZoom
    );
    this.updateImageTransform();
  }

  // Reset state
  private resetState(): void {
    this.state.zoom = 1;
    this.state.x = 0;
    this.state.y = 0;
    this.updateImageTransform();
  }

  // Update image transform
  private updateImageTransform(): void {
    if (!this.imageContainer) return;
    this.imageContainer.style.transform = `
      translate(${this.state.x}px, ${this.state.y}px) 
      scale(${this.state.zoom})
    `;
  }

  private styleElement: HTMLStyleElement | null = null;

  // Add styles
  private addStyles(): void {
    if (!this.styleElement) {
      this.styleElement = document.createElement('style');
      this.styleElement.textContent = `
        .image-viewer-control-btn {
          background: rgba(0, 0, 0, 0.8);
          color: white;
          border: none;
          padding: 8px 14px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 18px;
          transition: background 0.2s;
          user-select: none;
        }
        
        .image-viewer-control-btn:hover {
          background: rgba(0, 0, 0, 0.4);
        }
        
        .image-viewer-close-btn {
          position: absolute;
          top: 20px;
          right: 30px;
          color: white;
          font-size: 18px;
          cursor: pointer;
          z-index: 10001;
          user-select: none;
          width: 36px;
          height: 34px;
          display: flex;
          border-radius: 50%;
          justify-content: center;
          background: rgba(0, 0, 0, 0.8);
          transition: all 0.2s ease;
          line-height: 34px;
          padding-bottom:2px;
        }
        
        .image-viewer-close-btn:hover {
          background: rgba(0, 0, 0, 0.4);
        }
      `;
      document.head.appendChild(this.styleElement);
    }
  }

  // Remove styles
  private removeStyles(): void {
    if (this.styleElement) {
      document.head.removeChild(this.styleElement);
      this.styleElement = null;
    }
  }

  // Destroy instance
  destroy(): void {
    this.close();
    this.removeStyles();
  }
}
