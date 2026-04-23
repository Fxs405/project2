class PhotoPlayer {
    constructor() {
        this.photos = [];
        this.currentPhotoIndex = 0;
        this.isPlaying = false;
        this.playInterval = null;
        this.effects = [
            'fade-in',
            'slide-in-left',
            'slide-in-right',
            'slide-in-top',
            'slide-in-bottom',
            'zoom-in',
            'zoom-out',
            'rotate-in',
            'rotate-in-3d',
            'flip-in-x',
            'flip-in-y',
            'bounce-in',
            'swing-in',
            'scale-rotate',
            'slide-diagonal'
        ];
        this.animationDurations = {
            'fade-in': 800,
            'slide-in-left': 800,
            'slide-in-right': 800,
            'slide-in-top': 800,
            'slide-in-bottom': 800,
            'zoom-in': 800,
            'zoom-out': 800,
            'rotate-in': 1000,
            'rotate-in-3d': 1000,
            'flip-in-x': 800,
            'flip-in-y': 800,
            'bounce-in': 800,
            'swing-in': 1000,
            'scale-rotate': 800,
            'slide-diagonal': 800
        };
        this.init();
    }

    init() {
        this.cacheElements();
        this.bindEvents();
        this.loadPhotos();
    }

    cacheElements() {
        this.uploadArea = document.getElementById('upload-area');
        this.fileInput = document.getElementById('file-input');
        this.folderInput = document.getElementById('folder-input');
        this.uploadProgress = document.getElementById('upload-progress');
        this.progressFill = document.getElementById('progress-fill');
        this.progressText = document.getElementById('progress-text');
        
        this.playSettings = document.getElementById('play-settings');
        this.photoListSection = document.getElementById('photo-list-section');
        this.photoGrid = document.getElementById('photo-grid');
        this.photoCount = document.getElementById('photo-count');
        this.clearAllBtn = document.getElementById('clear-all-btn');
        this.startPlayerBtn = document.getElementById('start-player-btn');
        
        this.uploadSection = document.getElementById('upload-section');
        this.playerSection = document.getElementById('player-section');
        this.playerCanvas = document.getElementById('player-canvas');
        this.photoDisplay = document.getElementById('photo-display');
        this.playerBackground = document.getElementById('player-background');
        
        this.backBtn = document.getElementById('back-btn');
        this.effectSelect = document.getElementById('effect-select');
        this.modeSelect = document.getElementById('mode-select');
        this.intervalSelect = document.getElementById('interval-select');
        
        this.prevBtn = document.getElementById('prev-btn');
        this.nextBtn = document.getElementById('next-btn');
        this.playPauseBtn = document.getElementById('play-pause-btn');
        this.shuffleBtn = document.getElementById('shuffle-btn');
        this.currentPhotoInfo = document.getElementById('current-photo-info');
        
        this.toast = document.getElementById('toast');
    }

    bindEvents() {
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        this.uploadArea.addEventListener('click', (e) => {
            if (e.target === this.uploadArea || e.target.parentElement === this.uploadArea) {
                this.folderInput.click();
            }
        });
        
        this.folderInput.addEventListener('change', (e) => this.handleFolderSelect(e));
        
        this.clearAllBtn.addEventListener('click', () => this.clearAllPhotos());
        this.startPlayerBtn.addEventListener('click', () => this.startPlayer());
        
        this.backBtn.addEventListener('click', () => this.stopPlayer());
        
        this.effectSelect.addEventListener('change', () => this.updateEffect());
        this.modeSelect.addEventListener('change', () => this.updateMode());
        this.intervalSelect.addEventListener('change', () => this.updateInterval());
        
        this.prevBtn.addEventListener('click', () => this.prevPhoto());
        this.nextBtn.addEventListener('click', () => this.nextPhoto());
        this.playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        this.shuffleBtn.addEventListener('click', () => this.shufflePhotos());
    }

    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('drag-over');
    }

    handleDragLeave(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('drag-over');
    }

    async handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('drag-over');
        
        const items = e.dataTransfer.items;
        const files = [];
        
        if (items && items.length > 0) {
            for (let i = 0; i < items.length; i++) {
                const item = items[i];
                if (item.kind === 'file') {
                    const entry = item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
                    if (entry) {
                        await this.processEntry(entry, files);
                    } else {
                        const file = item.getAsFile();
                        if (file && this.isImageFile(file.name)) {
                            files.push(file);
                        }
                    }
                }
            }
        } else {
            const droppedFiles = Array.from(e.dataTransfer.files).filter(file => 
                this.isImageFile(file.name)
            );
            files.push(...droppedFiles);
        }
        
        if (files.length > 0) {
            this.uploadFiles(files);
        } else {
            this.showToast('没有找到有效的图片文件', 'warning');
        }
    }

    async processEntry(entry, files) {
        if (entry.isFile) {
            return new Promise((resolve) => {
                entry.file((file) => {
                    if (this.isImageFile(file.name)) {
                        files.push(file);
                    }
                    resolve();
                });
            });
        } else if (entry.isDirectory) {
            return new Promise((resolve) => {
                const reader = entry.createReader();
                reader.readEntries(async (entries) => {
                    for (const subEntry of entries) {
                        await this.processEntry(subEntry, files);
                    }
                    resolve();
                });
            });
        }
    }

    isImageFile(filename) {
        const extensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
        const ext = filename.split('.').pop().toLowerCase();
        return extensions.includes(ext);
    }

    handleFileSelect(e) {
        const files = Array.from(e.target.files).filter(file => 
            this.isImageFile(file.name)
        );
        
        if (files.length > 0) {
            this.uploadFiles(files);
        }
    }

    handleFolderSelect(e) {
        const files = Array.from(e.target.files).filter(file => 
            this.isImageFile(file.name)
        );
        
        if (files.length > 0) {
            this.uploadFiles(files);
        } else {
            this.showToast('文件夹中没有找到有效的图片文件', 'warning');
        }
    }

    async uploadFiles(files) {
        if (files.length === 0) {
            this.showToast('请选择有效的图片文件', 'error');
            return;
        }

        this.uploadProgress.style.display = 'block';
        this.progressFill.style.width = '0%';
        this.progressText.textContent = `正在上传 ${files.length} 张照片...`;

        const formData = new FormData();
        files.forEach(file => {
            formData.append('photos', file);
        });

        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (response.ok) {
                this.progressFill.style.width = '100%';
                this.progressText.textContent = '上传完成！';
                this.showToast(`成功上传 ${result.count} 张照片`, 'success');
                
                setTimeout(() => {
                    this.uploadProgress.style.display = 'none';
                    this.loadPhotos();
                }, 1000);
            } else {
                this.showToast(result.error || '上传失败', 'error');
                this.uploadProgress.style.display = 'none';
            }
        } catch (error) {
            console.error('Upload error:', error);
            this.showToast('上传出错，请重试', 'error');
            this.uploadProgress.style.display = 'none';
        }

        this.fileInput.value = '';
        this.folderInput.value = '';
    }

    async loadPhotos() {
        try {
            const response = await fetch('/photos');
            const result = await response.json();
            
            this.photos = result.photos || [];
            this.renderPhotoList();
        } catch (error) {
            console.error('Load photos error:', error);
            this.showToast('加载照片列表失败', 'error');
        }
    }

    renderPhotoList() {
        this.photoCount.textContent = this.photos.length;
        
        if (this.photos.length === 0) {
            this.photoListSection.style.display = 'none';
            this.playSettings.style.display = 'none';
            this.photoGrid.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🖼️</div>
                    <div class="empty-title">还没有上传照片</div>
                    <div class="empty-text">上传照片后就可以开始播放了</div>
                </div>
            `;
            return;
        }

        this.photoListSection.style.display = 'block';
        this.playSettings.style.display = 'block';
        
        this.photoGrid.innerHTML = this.photos.map((photo, index) => `
            <div class="photo-item" data-index="${index}">
                <img src="${photo.url}" alt="${photo.name}" loading="lazy">
                <div class="photo-overlay">
                    <button class="delete-btn" data-name="${photo.name}">删除</button>
                </div>
                <div class="photo-name">${photo.name}</div>
            </div>
        `).join('');

        this.photoGrid.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deletePhoto(btn.dataset.name);
            });
        });
    }

    async deletePhoto(filename) {
        try {
            const response = await fetch(`/delete/${filename}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                this.showToast('照片已删除', 'success');
                this.loadPhotos();
            } else {
                this.showToast('删除失败', 'error');
            }
        } catch (error) {
            console.error('Delete error:', error);
            this.showToast('删除出错', 'error');
        }
    }

    async clearAllPhotos() {
        if (this.photos.length === 0) return;
        
        if (!confirm(`确定要删除所有 ${this.photos.length} 张照片吗？`)) {
            return;
        }

        for (const photo of this.photos) {
            try {
                await fetch(`/delete/${photo.name}`, {
                    method: 'DELETE'
                });
            } catch (error) {
                console.error('Clear error:', error);
            }
        }

        this.showToast('所有照片已删除', 'success');
        this.loadPhotos();
    }

    startPlayer() {
        if (this.photos.length === 0) {
            this.showToast('请先上传照片', 'warning');
            return;
        }

        this.uploadSection.style.display = 'none';
        this.playerSection.style.display = 'block';
        
        this.currentPhotoIndex = 0;
        this.isPlaying = false;
        this.updatePlayPauseButton();
        
        this.displayRandomPhotos();
        
        if (this.modeSelect.value === 'auto') {
            this.startAutoPlay();
        }
    }

    stopPlayer() {
        this.stopAutoPlay();
        this.photoDisplay.innerHTML = '';
        
        this.playerSection.style.display = 'none';
        this.uploadSection.style.display = 'block';
    }

    startAutoPlay() {
        if (this.isPlaying) return;
        
        this.isPlaying = true;
        this.updatePlayPauseButton();
        
        const interval = parseInt(this.intervalSelect.value);
        this.playInterval = setInterval(() => {
            this.nextPhoto();
        }, interval);
    }

    stopAutoPlay() {
        this.isPlaying = false;
        this.updatePlayPauseButton();
        
        if (this.playInterval) {
            clearInterval(this.playInterval);
            this.playInterval = null;
        }
    }

    togglePlayPause() {
        if (this.isPlaying) {
            this.stopAutoPlay();
        } else {
            this.startAutoPlay();
        }
    }

    updatePlayPauseButton() {
        if (this.isPlaying) {
            this.playPauseBtn.textContent = '⏸';
            this.playPauseBtn.title = '暂停';
        } else {
            this.playPauseBtn.textContent = '▶';
            this.playPauseBtn.title = '播放';
        }
    }

    prevPhoto() {
        this.currentPhotoIndex = (this.currentPhotoIndex - 1 + this.photos.length) % this.photos.length;
        this.displayRandomPhotos();
    }

    nextPhoto() {
        this.currentPhotoIndex = (this.currentPhotoIndex + 1) % this.photos.length;
        this.displayRandomPhotos();
    }

    shufflePhotos() {
        this.currentPhotoIndex = Math.floor(Math.random() * this.photos.length);
        this.displayRandomPhotos();
    }

    getRandomEffect() {
        const selectedEffect = this.effectSelect.value;
        
        if (selectedEffect === 'random') {
            return this.effects[Math.floor(Math.random() * this.effects.length)];
        }
        
        const effectMap = {
            'fade': 'fade-in',
            'slide': ['slide-in-left', 'slide-in-right', 'slide-in-top', 'slide-in-bottom'][Math.floor(Math.random() * 4)],
            'zoom': ['zoom-in', 'zoom-out'][Math.floor(Math.random() * 2)],
            'rotate': ['rotate-in', 'rotate-in-3d'][Math.floor(Math.random() * 2)],
            'flip': ['flip-in-x', 'flip-in-y'][Math.floor(Math.random() * 2)],
            'bounce': 'bounce-in',
            'swing': 'swing-in'
        };
        
        return effectMap[selectedEffect] || 'fade-in';
    }

    getRandomPhotos(count) {
        if (this.photos.length === 0) return [];
        
        const shuffled = [...this.photos].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, Math.min(count, this.photos.length));
    }

    displayRandomPhotos() {
        if (this.photos.length === 0) return;

        const count = Math.min(Math.floor(Math.random() * 4) + 1, this.photos.length);
        const selectedPhotos = this.getRandomPhotos(count);

        const oldPhotos = this.photoDisplay.querySelectorAll('.player-photo');
        oldPhotos.forEach(photo => {
            photo.style.animation = 'fadeOut 0.5s ease forwards';
            setTimeout(() => photo.remove(), 500);
        });

        const canvasRect = this.playerCanvas.getBoundingClientRect();
        const canvasWidth = canvasRect.width;
        const canvasHeight = canvasRect.height;

        const positions = this.generatePositions(count, canvasWidth, canvasHeight);

        selectedPhotos.forEach((photo, index) => {
            setTimeout(() => {
                this.displayPhoto(photo, positions[index], index);
            }, index * 200);
        });

        if (selectedPhotos.length > 0) {
            this.playerBackground.style.backgroundImage = `url(${selectedPhotos[0].url})`;
        }

        this.currentPhotoInfo.textContent = `当前播放: ${selectedPhotos.length} 张照片 (共 ${this.photos.length} 张)`;
    }

    generatePositions(count, canvasWidth, canvasHeight) {
        const positions = [];
        const positionsList = [
            { left: '10%', top: '15%', scale: 0.85 },
            { left: '60%', top: '10%', scale: 0.8 },
            { left: '15%', top: '55%', scale: 0.75 },
            { left: '55%', top: '50%', scale: 0.8 }
        ];

        const shuffled = [...positionsList].sort(() => Math.random() - 0.5);
        
        for (let i = 0; i < count; i++) {
            positions.push({
                left: shuffled[i].left,
                top: shuffled[i].top,
                scale: shuffled[i].scale + (Math.random() * 0.2 - 0.1),
                zIndex: 10 + i
            });
        }

        return positions;
    }

    displayPhoto(photo, position, index) {
        const img = document.createElement('img');
        img.src = photo.url;
        img.className = 'player-photo';
        img.alt = photo.name;

        const effect = this.getRandomEffect();
        img.classList.add(effect);

        img.style.left = position.left;
        img.style.top = position.top;
        img.style.transform = `scale(${position.scale})`;
        img.style.zIndex = position.zIndex;

        const duration = this.animationDurations[effect] || 800;
        
        this.photoDisplay.appendChild(img);

        setTimeout(() => {
            if (img.parentElement) {
                img.style.animation = 'fadeOut 0.5s ease forwards';
                setTimeout(() => {
                    if (img.parentElement) {
                        img.remove();
                    }
                }, 500);
            }
        }, duration + 2000);
    }

    updateEffect() {
    }

    updateMode() {
        const mode = this.modeSelect.value;
        
        if (this.playerSection.style.display !== 'none') {
            if (mode === 'auto' && !this.isPlaying) {
                this.startAutoPlay();
            } else if (mode === 'manual' && this.isPlaying) {
                this.stopAutoPlay();
            }
        }
    }

    updateInterval() {
        if (this.isPlaying) {
            this.stopAutoPlay();
            this.startAutoPlay();
        }
    }

    showToast(message, type = 'info') {
        this.toast.textContent = message;
        this.toast.className = 'toast';
        
        if (type === 'success') {
            this.toast.classList.add('success');
        } else if (type === 'error') {
            this.toast.classList.add('error');
        } else if (type === 'warning') {
            this.toast.classList.add('warning');
        }
        
        this.toast.classList.add('show');
        
        setTimeout(() => {
            this.toast.classList.remove('show');
        }, 3000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new PhotoPlayer();
});
