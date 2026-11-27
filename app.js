// State tracking
let currentFont = "'Playfair Display', serif";
let currentAlign = "center";
let isStoryRatio = true;

// DOM Elements
const quoteInput = document.getElementById('quoteInput');
const authorInput = document.getElementById('authorInput');
const quoteDisplay = document.getElementById('quoteDisplay');
const authorDisplay = document.getElementById('authorDisplay');
const quoteCard = document.getElementById('quoteCard');

const sizeSlider = document.getElementById('sizeSlider');
const spacingSlider = document.getElementById('spacingSlider');
const ratioBtn = document.getElementById('ratioBtn');
const exportBtn = document.getElementById('exportBtn');

// Sync input changes to live preview
function render() {
    quoteDisplay.textContent = quoteInput.value.trim() || "Your quote text here";
    authorDisplay.textContent = authorInput.value.trim();

    quoteDisplay.style.fontFamily = currentFont;
    quoteDisplay.style.fontSize = `${sizeSlider.value}px`;
    quoteDisplay.style.letterSpacing = `${spacingSlider.value}px`;

    quoteCard.style.textAlign = currentAlign;
    quoteCard.style.alignItems = currentAlign === 'left' ? 'flex-start' : currentAlign === 'right' ? 'flex-end' : 'center';
}

// Input Event Listeners
quoteInput.addEventListener('input', render);
authorInput.addEventListener('input', render);
sizeSlider.addEventListener('input', render);
spacingSlider.addEventListener('input', render);

// Bottom Sheet Tab Switcher
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        document.getElementById(btn.dataset.tab).classList.add('active');
    });
});

// Font Chip Switcher
document.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
        document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        currentFont = chip.dataset.font;
        render();
    });
});

// Alignment Switcher
document.querySelectorAll('.align-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.align-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentAlign = btn.dataset.align;
        render();
    });
});

// Aspect Ratio Toggle (9:16 vs 1:1)
ratioBtn.addEventListener('click', () => {
    isStoryRatio = !isStoryRatio;
    if (isStoryRatio) {
        quoteCard.classList.remove('aspect-square');
        quoteCard.classList.add('aspect-story');
        ratioBtn.textContent = '9:16 Story';
    } else {
        quoteCard.classList.remove('aspect-story');
        quoteCard.classList.add('aspect-square');
        ratioBtn.textContent = '1:1 Square';
    }
});

// Canvas Export Helper: Parses primary font name for Canvas context
function parseFontName(fontFamilyStr) {
    return fontFamilyStr.split(',')[0].replace(/'/g, '').trim();
}

// Native Canvas Export to PNG
exportBtn.addEventListener('click', async () => {
    exportBtn.textContent = "Generating...";

    // Wait for document fonts to load before canvas rendering
    await document.fonts.ready;

    // Set dimensions based on ratio target
    const width = 1080;
    const height = isStoryRatio ? 1920 : 1080;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Solid Black Background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Border Frame
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 40, width - 80, height - 80);

    // Draw Watermark
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.font = '600 20px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('QUOTE MAKER', width / 2, 100);

    // Measure and Wrap Text
    const fontSize = parseInt(sizeSlider.value) * 2.2;
    const cleanFontName = parseFontName(currentFont);
    ctx.fillStyle = '#ffffff';
    ctx.font = `${fontSize}px "${cleanFontName}"`;
    ctx.textAlign = currentAlign;

    const xPos = currentAlign === 'left' ? 120 : currentAlign === 'right' ? width - 120 : width / 2;
    const words = quoteInput.value.split(' ');
    const lines = [];
    let currentLine = words[0] || '';
    const maxTextWidth = width - 240;

    for (let i = 1; i < words.length; i++) {
        const testLine = currentLine + ' ' + words[i];
        if (ctx.measureText(testLine).width < maxTextWidth) {
            currentLine = testLine;
        } else {
            lines.push(currentLine);
            currentLine = words[i];
        }
    }
    lines.push(currentLine);

    // Center vertical alignment
    const lineHeight = fontSize * 1.4;
    const totalHeight = lines.length * lineHeight;
    let startY = (height - totalHeight) / 2;

    lines.forEach(line => {
        ctx.fillText(line, xPos, startY);
        startY += lineHeight;
    });

    // Author Text
    if (authorInput.value.trim()) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.font = '32px Inter, sans-serif';
        ctx.fillText(authorInput.value.trim(), xPos, startY + 40);
    }

    // Trigger Native Share or Fallback Download
    canvas.toBlob(async (blob) => {
        const file = new File([blob], 'quote.png', { type: 'image/png' });

        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
                await navigator.share({
                    files: [file],
                    title: 'Quote',
                    text: 'Created with Quote Maker'
                });
            } catch (err) {
                // User cancelled share window
            }
        } else {
            // Direct Download Fallback
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'quote.png';
            a.click();
        }
        exportBtn.textContent = "Share / Save";
    });
});

// Initial Render
render();