// Configuração do Firebase
const firebaseConfig = {
    apiKey: "AIzaSyB7wKp2H-F78loLubEY0oN6rL9JzsuJafk",
    authDomain: "validacao-912e6.firebaseapp.com",
    projectId: "validacao-912e6",
    storageBucket: "validacao-912e6.firebasestorage.app",
    messagingSenderId: "473403577005",
    appId: "1:473403577005:web:b7f0481ec34aa09225ec24"
};

// Inicializar Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();
const storage = firebase.storage();

// Variáveis globais
let isDrawing = false;
let lastX = 0;
let lastY = 0;
let currentColor = '#000000';
let currentThickness = 2;
let currentSignatureMethod = 'upload';
let validationHistory = [];
let currentFile = null;

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

function initializeApp() {
    initializeCanvas();
    setupEventListeners();
    loadHistoryFromFirebase();
    updateSaveButtonVisibility();
}

function initializeCanvas() {
    const canvas = document.getElementById('signatureCanvas');
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = currentColor;
    ctx.lineWidth = currentThickness;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    updateSettingsDisplay();
}

function setupEventListeners() {
    // Eventos dos tabs
    document.querySelectorAll('.tab-button').forEach(button => {
        button.addEventListener('click', function() {
            switchTab(this.getAttribute('data-tab'));
        });
    });
    
    // Eventos de upload
    document.getElementById('uploadArea').addEventListener('click', () => {
        document.getElementById('fileInput').click();
    });
    
    document.getElementById('uploadArea').addEventListener('dragover', (e) => {
        e.preventDefault();
        e.currentTarget.style.backgroundColor = '#f0f0f0';
    });
    
    document.getElementById('uploadArea').addEventListener('dragleave', (e) => {
        e.currentTarget.style.backgroundColor = '';
    });
    
    document.getElementById('uploadArea').addEventListener('drop', (e) => {
        e.preventDefault();
        e.currentTarget.style.backgroundColor = '';
        if (e.dataTransfer.files.length) {
            document.getElementById('fileInput').files = e.dataTransfer.files;
            handleFileSelection();
        }
    });
    
    document.getElementById('fileInput').addEventListener('change', handleFileSelection);
    
    // Eventos do canvas
    const canvas = document.getElementById('signatureCanvas');
    canvas.addEventListener('mousedown', startDrawing);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stopDrawing);
    canvas.addEventListener('mouseout', stopDrawing);
    
    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove);
    canvas.addEventListener('touchend', stopDrawing);
    
    // Eventos dos controles
    document.getElementById('clearCanvas').addEventListener('click', clearCanvas);
    document.getElementById('changeColor').addEventListener('click', toggleColorPicker);
    document.getElementById('changeThickness').addEventListener('click', toggleThicknessSlider);
    document.getElementById('colorPicker').addEventListener('input', updateColor);
    document.getElementById('thicknessSlider').addEventListener('input', updateThickness);
    document.getElementById('saveDrawingBtn').addEventListener('click', saveDrawing);
    
    // Eventos principais
    document.getElementById('validateBtn').addEventListener('click', validateSignature);
    document.getElementById('clearBtn').addEventListener('click', clearAll);
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}Tab`).classList.add('active');
    
    currentSignatureMethod = tabName;
    updateSaveButtonVisibility();
}

function startDrawing(e) {
    isDrawing = true;
    document.getElementById('signatureCanvas').classList.add('drawing-active');
    [lastX, lastY] = getCoordinates(e);
}

function draw(e) {
    if (!isDrawing) return;
    
    const canvas = document.getElementById('signatureCanvas');
    const ctx = canvas.getContext('2d');
    const [x, y] = getCoordinates(e);
    
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
    
    [lastX, lastY] = [x, y];
}

function stopDrawing() {
    isDrawing = false;
    document.getElementById('signatureCanvas').classList.remove('drawing-active');
    updateSaveButtonVisibility();
}

function handleTouchStart(e) {
    e.preventDefault();
    startDrawing(e.touches[0]);
}

function handleTouchMove(e) {
    e.preventDefault();
    draw(e.touches[0]);
}

function getCoordinates(e) {
    const canvas = document.getElementById('signatureCanvas');
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return [
        (e.clientX - rect.left) * scaleX,
        (e.clientY - rect.top) * scaleY
    ];
}

function clearCanvas() {
    const canvas = document.getElementById('signatureCanvas');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    updateSaveButtonVisibility();
}

function toggleColorPicker() {
    const colorPicker = document.getElementById('colorPicker');
    const thicknessSlider = document.getElementById('thicknessSlider');
    
    colorPicker.style.display = colorPicker.style.display === 'none' ? 'block' : 'none';
    thicknessSlider.style.display = 'none';
}

function toggleThicknessSlider() {
    const colorPicker = document.getElementById('colorPicker');
    const thicknessSlider = document.getElementById('thicknessSlider');
    
    thicknessSlider.style.display = thicknessSlider.style.display === 'none' ? 'block' : 'none';
    colorPicker.style.display = 'none';
}

function updateColor(e) {
    currentColor = e.target.value;
    const ctx = document.getElementById('signatureCanvas').getContext('2d');
    ctx.strokeStyle = currentColor;
    updateSettingsDisplay();
}

function updateThickness(e) {
    currentThickness = parseInt(e.target.value);
    const ctx = document.getElementById('signatureCanvas').getContext('2d');
    ctx.lineWidth = currentThickness;
    updateSettingsDisplay();
}

function updateSettingsDisplay() {
    document.getElementById('currentColor').textContent = currentColor === '#000000' ? 'Preto' : currentColor;
    document.getElementById('currentThickness').textContent = currentThickness + 'px';
}

function updateSaveButtonVisibility() {
    const saveBtn = document.getElementById('saveDrawingBtn');
    if (currentSignatureMethod === 'draw' && !isCanvasEmpty()) {
        saveBtn.style.display = 'block';
    } else {
        saveBtn.style.display = 'none';
    }
}

function isCanvasEmpty() {
    const canvas = document.getElementById('signatureCanvas');
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] !== 0) return false;
    }
    return true;
}

function saveDrawing() {
    if (isCanvasEmpty()) {
        alert('Por favor, desenhe uma assinatura primeiro.');
        return;
    }
    
    // Converter canvas para imagem
    const canvas = document.getElementById('signatureCanvas');
    const dataURL = canvas.toDataURL('image/png');
    
    // Criar um blob a partir do dataURL
    const blob = dataURLtoBlob(dataURL);
    currentFile = new File([blob], 'signature.png', { type: 'image/png' });
    
    // Atualizar preview
    const previewImage = document.getElementById('previewImage');
    const noPreviewText = document.getElementById('noPreviewText');
    
    previewImage.src = dataURL;
    previewImage.style.display = 'block';
    noPreviewText.style.display = 'none';
    
    // Mudar para tab de upload
    switchTab('upload');
    resetValidationResult();
}

function dataURLtoBlob(dataURL) {
    const parts = dataURL.split(';base64,');
    const contentType = parts[0].split(':')[1];
    const raw = window.atob(parts[1]);
    const uInt8Array = new Uint8Array(raw.length);
    
    for (let i = 0; i < raw.length; ++i) {
        uInt8Array[i] = raw.charCodeAt(i);
    }
    
    return new Blob([uInt8Array], { type: contentType });
}

function handleFileSelection() {
    const fileInput = document.getElementById('fileInput');
    const previewImage = document.getElementById('previewImage');
    const noPreviewText = document.getElementById('noPreviewText');
    
    if (fileInput.files && fileInput.files[0]) {
        const file = fileInput.files[0];
        
        // Verificar se é uma imagem
        if (!file.type.match('image.*')) {
            alert('Por favor, selecione um arquivo de imagem.');
            return;
        }
        
        currentFile = file;
        
        const reader = new FileReader();
        
        reader.onload = function(e) {
            previewImage.src = e.target.result;
            previewImage.style.display = 'block';
            noPreviewText.style.display = 'none';
            
            // Resetar resultado
            resetValidationResult();
        };
        
        reader.readAsDataURL(file);
    }
}

function validateSignature() {
    if (currentSignatureMethod === 'upload' && !currentFile) {
        alert('Por favor, selecione uma imagem de assinatura primeiro.');
        return;
    }
    
    if (currentSignatureMethod === 'draw' && isCanvasEmpty()) {
        alert('Por favor, desenhe uma assinatura primeiro.');
        return;
    }
    
    processValidation();
}

function clearAll() {
    if (currentSignatureMethod === 'upload') {
        document.getElementById('fileInput').value = '';
        document.getElementById('previewImage').src = '';
        document.getElementById('previewImage').style.display = 'none';
        document.getElementById('noPreviewText').style.display = 'block';
        currentFile = null;
    } else {
        clearCanvas();
    }
    resetValidationResult();
}

function resetValidationResult() {
    document.getElementById('resultIcon').textContent = '⏳';
    document.getElementById('resultText').textContent = 'Aguardando validação';
    document.getElementById('resultText').className = 'result-text pending';
    document.getElementById('details').style.display = 'none';
}

async function processValidation() {
    // Mostrar estado de processamento
    document.getElementById('resultIcon').textContent = '🔍';
    document.getElementById('resultText').textContent = 'Analisando assinatura...';
    document.getElementById('resultText').className = 'result-text pending';
    document.getElementById('details').style.display = 'none';
    
    try {
        let file = currentFile;
        
        if (currentSignatureMethod === 'draw') {
            // Converter canvas para blob
            const canvas = document.getElementById('signatureCanvas');
            const dataURL = canvas.toDataURL('image/png');
            file = dataURLtoBlob(dataURL);
            file = new File([file], 'signature.png', { type: 'image/png' });
        }
        
        // Upload da imagem para o Firebase Storage
        const storageRef = storage.ref();
        const fileRef = storageRef.child('signatures/' + Date.now() + '_' + file.name);
        const uploadTask = await fileRef.put(file);
        const downloadURL = await uploadTask.ref.getDownloadURL();
        
        // Simular análise da assinatura
        const validationResult = await analyzeSignature(file);
        
        // Salvar resultado no Firestore
        await saveValidationResult(validationResult, downloadURL);
        
        // Atualizar interface
        updateValidationUI(validationResult);
        
        // Adicionar ao histórico local
        addToHistory(validationResult);
        
    } catch (error) {
        console.error('Erro na validação:', error);
        document.getElementById('resultIcon').textContent = '❌';
        document.getElementById('resultText').textContent = 'Erro na validação';
        document.getElementById('resultText').className = 'result-text invalid';
        
        const errorDetails = [
            'Erro no processamento: ' + error.message,
            'Tente novamente com outra imagem'
        ];
        
        showValidationDetails(false, 0, errorDetails);
    }
}

async function analyzeSignature(file) {
    // Simular tempo de processamento
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Em produção, aqui você integraria com uma API real de análise de assinaturas
    const isValid = Math.random() > 0.5;
    const confidence = (Math.random() * 30 + 70).toFixed(2);
    
    return {
        isValid: isValid,
        confidence: parseFloat(confidence),
        timestamp: new Date(),
        details: {
            patternMatch: isValid ? 'Compatível' : 'Incompatível',
            strokeConsistency: (confidence - 10).toFixed(2) + '%',
            writingSpeed: (Math.random() * 40 + 60).toFixed(2) + '%',
            pressureApplied: (Math.random() * 50 + 50).toFixed(2) + '%',
            signatureSize: 'Normal',
            angleVariation: (Math.random() * 15 + 5).toFixed(2) + '°'
        }
    };
}

async function saveValidationResult(result, imageUrl) {
    const validationData = {
        imageUrl: imageUrl,
        isValid: result.isValid,
        confidence: result.confidence,
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        details: result.details,
        status: 'processed'
    };
    
    await db.collection('validations').add(validationData);
}

async function loadHistoryFromFirebase() {
    try {
        const snapshot = await db.collection('validations')
            .orderBy('timestamp', 'desc')
            .limit(5)
            .get();
        
        validationHistory = [];
        
        snapshot.forEach(doc => {
            const data = doc.data();
            validationHistory.push({
                id: doc.id,
                timestamp: data.timestamp?.toDate() || new Date(),
                isValid: data.isValid,
                confidence: data.confidence,
                imageUrl: data.imageUrl
            });
        });
        
        updateHistoryDisplay();
    } catch (error) {
        console.error('Erro ao carregar histórico:', error);
    }
}

function updateValidationUI(result) {
    const resultIcon = document.getElementById('resultIcon');
    const resultText = document.getElementById('resultText');
    
    if (result.isValid) {
        resultIcon.textContent = '✅';
        resultText.textContent = 'Assinatura VÁLIDA';
        resultText.className = 'result-text valid';
    } else {
        resultIcon.textContent = '❌';
        resultText.textContent = 'Assinatura INVÁLIDA';
        resultText.className = 'result-text invalid';
    }
    
    showValidationDetails(result.isValid, result.confidence, result.details);
}

function showValidationDetails(isValid, confidence, detailsObj) {
    const details = document.getElementById('details');
    const detailsList = document.getElementById('detailsList');
    
    detailsList.innerHTML = '';
    
    const detailsItems = [
        `Confiança da análise: ${confidence}%`,
        `Padrões de assinatura: ${detailsObj.patternMatch}`,
        `Consistência do traço: ${detailsObj.strokeConsistency}`,
        `Velocidade de escrita: ${detailsObj.writingSpeed}`,
        `Pressão aplicada: ${detailsObj.pressureApplied}`,
        `Tamanho da assinatura: ${detailsObj.signatureSize}`,
        `Variação angular: ${detailsObj.angleVariation}`
    ];
    
    detailsItems.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item;
        detailsList.appendChild(li);
    });
    
    details.style.display = 'block';
}

function addToHistory(result) {
    const now = new Date();
    const timeString = now.toLocaleTimeString();
    const dateString = now.toLocaleDateString();
    
    const historyItem = {
        id: Date.now(),
        timestamp: `${dateString} ${timeString}`,
        isValid: result.isValid,
        confidence: result.confidence
    };
    
    validationHistory.unshift(historyItem);
    
    // Manter apenas os últimos 5 itens no histórico
    if (validationHistory.length > 5) {
        validationHistory = validationHistory.slice(0, 5);
    }
    
    updateHistoryDisplay();
}

function updateHistoryDisplay() {
    const historyList = document.getElementById('historyList');
    
    historyList.innerHTML = '';
    
    if (validationHistory.length === 0) {
        historyList.innerHTML = '<p class="history-empty">Nenhuma validação realizada ainda.</p>';
        return;
    }
    
    validationHistory.forEach(item => {
        const historyElement = document.createElement('div');
        historyElement.className = 'history-item';
        
        const statusClass = item.isValid ? 'valid' : 'invalid';
        const statusText = item.isValid ? 'Válida' : 'Inválida';
        
        historyElement.innerHTML = `
            <div>
                <strong>${item.timestamp}</strong>
            </div>
            <div class="history-status ${statusClass}">
                ${statusText} (${item.confidence}%)
            </div>
        `;
        
        historyList.appendChild(historyElement);
    });
}

// Funções adicionais para funcionalidades extras
function downloadSignature() {
    if (currentSignatureMethod === 'upload' && !currentFile) {
        alert('Nenhuma assinatura para download.');
        return;
    }
    
    let dataURL;
    let filename;
    
    if (currentSignatureMethod === 'upload') {
        dataURL = document.getElementById('previewImage').src;
        filename = 'assinatura_uploadada.png';
    } else {
        const canvas = document.getElementById('signatureCanvas');
        dataURL = canvas.toDataURL('image/png');
        filename = 'minha_assinatura.png';
    }
    
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataURL;
    link.click();
}

function shareResults() {
    const resultText = document.getElementById('resultText').textContent;
    const confidence = validationHistory.length > 0 ? validationHistory[0].confidence : 'N/A';
    
    const shareText = `Resultado da validação de assinatura: ${resultText} (Confiança: ${confidence}%)`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Validação de Assinatura',
            text: shareText,
            url: window.location.href
        });
    } else {
        // Fallback para copiar para área de transferência
        navigator.clipboard.writeText(shareText).then(() => {
            alert('Resultados copiados para a área de transferência!');
        });
    }
}

function batchAddSignatures() {
    alert('Funcionalidade de adicionar múltiplas assinaturas em lote.');
    // Implementação para adicionar múltiplos arquivos
}

function batchProcessSignatures() {
    alert('Processando múltiplas assinaturas em lote...');
    // Implementação para processamento em lote
}

function showAdvancedOptions() {
    const advancedOptions = document.querySelector('.advanced-options');
    if (advancedOptions) {
        advancedOptions.style.display = advancedOptions.style.display === 'none' ? 'block' : 'none';
    }
}

function changeAnalysisMode(mode) {
    alert(`Modo de análise alterado para: ${mode}`);
    // Implementação para alterar o modo de análise
}

function exportResults(format) {
    alert(`Exportando resultados no formato: ${format}`);
    // Implementação para exportar resultados
}

function revalidateSignature() {
    if (validationHistory.length > 0) {
        validateSignature();
    } else {
        alert('Nenhuma assinatura para revalidar.');
    }
}

// Inicializar tooltips e outras funcionalidades
function initializeTooltips() {
    // Implementação de tooltips para elementos da interface
    const elements = document.querySelectorAll('[data-tooltip]');
    elements.forEach(element => {
        element.addEventListener('mouseenter', showTooltip);
        element.addEventListener('mouseleave', hideTooltip);
    });
}

function showTooltip(e) {
    // Implementação para mostrar tooltip
}

function hideTooltip(e) {
    // Implementação para esconder tooltip
}

// Funções de utilidade
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getCurrentDateTime() {
    const now = new Date();
    return now.toLocaleString('pt-BR');
}

function generateReport() {
    const report = {
        timestamp: getCurrentDateTime(),
        result: document.getElementById('resultText').textContent,
        confidence: validationHistory.length > 0 ? validationHistory[0].confidence : 'N/A',
        details: Array.from(document.querySelectorAll('#detailsList li')).map(li => li.textContent)
    };
    
    return JSON.stringify(report, null, 2);
}

// Event listeners para funcionalidades extras
document.addEventListener('DOMContentLoaded', function() {
    // Adicionar event listeners para botões extras
    const downloadBtn = document.createElement('button');
    downloadBtn.textContent = 'Download';
    downloadBtn.className = 'action-btn download-btn';
    downloadBtn.addEventListener('click', downloadSignature);
    
    const shareBtn = document.createElement('button');
    shareBtn.textContent = 'Compartilhar';
    shareBtn.className = 'action-btn share-btn';
    shareBtn.addEventListener('click', shareResults);
    
    const signatureActions = document.querySelector('.signature-actions');
    if (signatureActions) {
        signatureActions.appendChild(downloadBtn);
        signatureActions.appendChild(shareBtn);
    }
    
    // Inicializar tooltips
    initializeTooltips();
});