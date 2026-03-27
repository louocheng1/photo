const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const editor = document.getElementById('editor');
const widthInput = document.getElementById('width-input');
const heightInput = document.getElementById('height-input');
const scaleInput = document.getElementById('scale-input');
const lockAspect = document.getElementById('lock-aspect');
const prefixInput = document.getElementById('prefix-input');
const processAllBtn = document.getElementById('process-all-btn');
const resetBtn = document.getElementById('reset-btn');
const fileList = document.getElementById('file-list');
const fileCount = document.getElementById('file-count');
const canvas = document.getElementById('process-canvas');
const ctx = canvas.getContext('2d');

let imageQueue = [];

// Event listeners
dropZone.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.style.borderColor = 'var(--primary)'; });
dropZone.addEventListener('dragleave', () => { dropZone.style.borderColor = 'var(--glass-border)'; });
dropZone.addEventListener('drop', (e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); });

resetBtn.addEventListener('click', () => { location.reload(); });

async function handleFiles(files) {
    if (files.length === 0) return;
    
    imageQueue = [];
    fileList.innerHTML = '';
    
    const loadingPromises = [];

    for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        
        const promise = new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const item = {
                        name: file.name,
                        ext: file.name.substring(file.name.lastIndexOf('.')),
                        img: img,
                        width: img.width,
                        height: img.height
                    };
                    imageQueue.push(item);
                    addToFileListUI(item);
                    resolve();
                };
                img.src = e.target.result;
            };
            reader.readAsDataURL(file);
        });
        loadingPromises.push(promise);
    }

    await Promise.all(loadingPromises);
    
    if (imageQueue.length > 0) {
        dropZone.classList.add('hidden');
        editor.classList.remove('hidden');
        fileCount.textContent = imageQueue.length;
    }
}

function addToFileListUI(item) {
    const div = document.createElement('div');
    div.className = 'file-item';
    div.innerHTML = `<strong>${item.name}</strong> <span>${item.width}x${item.height}</span>`;
    fileList.appendChild(div);
}

// Logic for sync inputs
widthInput.addEventListener('input', () => {
    if (lockAspect.checked && widthInput.value && imageQueue.length > 0) {
        const ratio = imageQueue[0].height / imageQueue[0].width;
        heightInput.value = Math.round(widthInput.value * ratio);
    }
});

heightInput.addEventListener('input', () => {
    if (lockAspect.checked && heightInput.value && imageQueue.length > 0) {
        const ratio = imageQueue[0].width / imageQueue[0].height;
        widthInput.value = Math.round(heightInput.value * ratio);
    }
});

// Process All
processAllBtn.addEventListener('click', async () => {
    processAllBtn.disabled = true;
    processAllBtn.textContent = "處理中...";
    
    for (let i = 0; i < imageQueue.length; i++) {
        const item = imageQueue[i];
        let targetW = item.width;
        let targetH = item.height;

        // Apply scale if present
        if (scaleInput.value) {
            const factor = scaleInput.value / 100;
            targetW = Math.round(item.width * factor);
            targetH = Math.round(item.height * factor);
        }

        // Apply specific width/height if present
        if (widthInput.value) {
            targetW = parseInt(widthInput.value);
            if (lockAspect.checked) {
                targetH = Math.round(item.height * (targetW / item.width));
            }
        }
        if (heightInput.value) {
            targetH = parseInt(heightInput.value);
            if (lockAspect.checked && !widthInput.value) {
                targetW = Math.round(item.width * (targetH / item.height));
            }
        }

        canvas.width = targetW;
        canvas.height = targetH;
        ctx.drawImage(item.img, 0, 0, targetW, targetH);
        
        const prefix = prefixInput.value || "";
        const fileName = prefix ? `${prefix}_${(i+1).toString().padStart(3, '0')}${item.ext}` : item.name;

        await downloadCanvas(fileName);
        // Small delay to prevent browser download block
        await new Promise(r => setTimeout(r, 200));
    }

    processAllBtn.disabled = false;
    processAllBtn.textContent = "處理完成！再試一次";
});

function downloadCanvas(name) {
    return new Promise((resolve) => {
        const link = document.createElement('a');
        link.download = name;
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        resolve();
    });
}
