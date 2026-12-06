const uploadInput = document.getElementById("imageUpload");
const uploadBtn = document.getElementById("uploadBtn");
const canvas = document.getElementById("asciiCanvas");
const ctx = canvas.getContext("2d");

const resolution = document.getElementById("resolution");
const speed = document.getElementById("speed");
const textColor = document.getElementById("textColor");
const bgColor = document.getElementById("bgColor");
const effect = document.getElementById("effect");

const downloadBtn = document.getElementById("downloadBtn");
const downloadGifBtn = document.getElementById("downloadGifBtn");

// Audio reaction setup
const startAudioBtn = document.getElementById("startAudioBtn");
const stopAudioBtn = document.getElementById("stopAudioBtn");

let audioContext;
let analyser;
let microphone;
let audioData;
let audioActive = false;
let audioLevel = 0;
let audioStream;

const characters = " .:-=+*#%@";

let image = new Image();
let imageLoaded = false;
let asciiGrid = [];
let animationTime = 0;

let mouse = { x: -1000, y: -1000 };
let ripples = [];

const cellWidth = 9;
const cellHeight = 14;

// Open file selection
uploadBtn.addEventListener("click", () => {
    uploadInput.click();
});

// Upload image
uploadInput.addEventListener("change", function () {

    const file = this.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = function (event) {

        image.onload = function () {
            imageLoaded = true;
            generateASCII();
        };

        image.src = event.target.result;
    };

    reader.readAsDataURL(file);
});

// Convert image to ASCII
function generateASCII() {

    const columns = Number(resolution.value);

    const rows = Math.max(
        1,
        Math.floor(columns * image.height / image.width * 0.5)
    );

    const tempCanvas = document.createElement("canvas");
    const tempCtx = tempCanvas.getContext("2d");

    tempCanvas.width = columns;
    tempCanvas.height = rows;

    tempCtx.drawImage(image, 0, 0, columns, rows);

    const data = tempCtx.getImageData(
        0, 0, columns, rows
    ).data;

    asciiGrid = [];

    for (let y = 0; y < rows; y++) {

        let line = [];

        for (let x = 0; x < columns; x++) {

            const i = (y * columns + x) * 4;

            const brightness =
                0.299 * data[i] +
                0.587 * data[i + 1] +
                0.114 * data[i + 2];

            const index = Math.floor(
                brightness / 255 * (characters.length - 1)
            );

            line.push(characters[index]);
        }

        asciiGrid.push(line);
    }

    canvas.width = columns * cellWidth;
    canvas.height = rows * cellHeight;
}

// Mouse interaction
canvas.addEventListener("mousemove", function (event) {

    const rect = canvas.getBoundingClientRect();

    mouse.x = (event.clientX - rect.left) *
        canvas.width / rect.width;

    mouse.y = (event.clientY - rect.top) *
        canvas.height / rect.height;
});

canvas.addEventListener("mouseleave", function () {
    mouse.x = -1000;
    mouse.y = -1000;
});

// Click ripple
canvas.addEventListener("click", function (event) {

    const rect = canvas.getBoundingClientRect();

    ripples.push({
        x: (event.clientX - rect.left) * canvas.width / rect.width,
        y: (event.clientY - rect.top) * canvas.height / rect.height,
        radius: 0
    });
});

// Animation
function animate() {

    // Read microphone sound level
if (audioActive && analyser && audioData) {
    analyser.getByteFrequencyData(audioData);

    const sum = audioData.reduce((a, b) => a + b, 0);
    audioLevel = sum / audioData.length / 255;
} else {
    audioLevel = 0;
}

    requestAnimationFrame(animate);

    ctx.fillStyle = bgColor.value;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!imageLoaded) return;

    animationTime += Number(speed.value) * 0.02;

    ctx.font = `${cellHeight}px monospace`;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    const currentEffect = effect.value;

    const rotation = animationTime * 0.7;
    const rotationCos = Math.cos(rotation);

    for (let y = 0; y < asciiGrid.length; y++) {

        for (let x = 0; x < asciiGrid[y].length; x++) {

            const px = x * cellWidth;
            const py = y * cellHeight;

            let offsetX = 0;
            let offsetY = 0;
            let depth = 1;

            // Wave effect
            if (currentEffect === "wave") {

                offsetY = Math.sin(
                    x * 0.12 + animationTime
                ) * 4;
            }

            // Glitch effect
            if (currentEffect === "glitch" && Math.random() > 0.997) {

                offsetY = (Math.random() - 0.5) * 20;
                offsetX = (Math.random() - 0.5) * 15;
            }

            // Ripple effect
            if (currentEffect === "ripple") {

                ripples.forEach(ripple => {

                    const distance = Math.hypot(
                        px - ripple.x,
                        py - ripple.y
                    );

                    if (Math.abs(distance - ripple.radius) < 15) {
                        offsetY += 8;
                    }
                });
            }

            // 3D Depth Effect
            if (currentEffect === "3d") {

                depth = 1 + Math.sin(
                    x * 0.08 + y * 0.08 + animationTime
                ) * 0.25;

                offsetX = Math.sin(
                    animationTime + y * 0.1
                ) * 3;

                offsetY = Math.cos(
                    animationTime + x * 0.1
                ) * 3;
            }

            // 3D Rotation Effect
            if (currentEffect === "rotate3d") {

                const centerX = canvas.width / 2;
                const centerY = canvas.height / 2;

                const relativeX = px - centerX;

                offsetX = relativeX * rotationCos - relativeX;

                offsetY = relativeX * Math.sin(rotation) * 0.08;

                depth = Math.max(
                    0.12,
                    Math.abs(rotationCos)
                );

            }

            // Particle Explosion Effect
const dx = px - mouse.x;
const dy = py - mouse.y;

const distance = Math.hypot(dx, dy);

if (currentEffect === "particle" && distance < 130) {

    const force = (1 - distance / 130) * 35;

    const safeDistance = Math.max(distance, 1);

    offsetX += (dx / safeDistance) * force;
    offsetY += (dy / safeDistance) * force;
}

            // Neon Glow Effect
            ctx.save();

            ctx.shadowBlur =
                currentEffect === "neon" ? 20 : 0;

            ctx.shadowColor = textColor.value;
            ctx.fillStyle = textColor.value;

            ctx.translate(
                px + offsetX,
                py + cellHeight + offsetY
            );

            ctx.scale(depth, depth);

            // Extra depth shading for 3D rotation
            if (currentEffect === "rotate3d") {

                ctx.globalAlpha =
                    0.5 + Math.abs(rotationCos) * 0.5;
            }

            ctx.fillText(asciiGrid[y][x], 0, 0);

            ctx.restore();
        }
    }

    // Update ripples
    ripples.forEach(r => r.radius += 3);

    ripples = ripples.filter(
        r => r.radius < Math.max(canvas.width, canvas.height)
    );
}

// Download ASCII text
downloadBtn.addEventListener("click", function () {

    if (!imageLoaded) {
        alert("Upload an image first!");
        return;
    }

    const output = asciiGrid
        .map(row => row.join(""))
        .join("\n");

    const blob = new Blob([output], {
        type: "text/plain"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "ASCII-Art.txt";

    link.click();

    URL.revokeObjectURL(url);
});

// Resolution change
resolution.addEventListener("input", function () {

    if (imageLoaded) {
        generateASCII();
    }
});

// Start animation
animate();

// Animated GIF Download
downloadGifBtn.addEventListener("click", function () {

    if (!imageLoaded) {
        alert("Please upload an image first!");
        return;
    }

    if (typeof GIF === "undefined") {
        alert("GIF library failed to load. Check your internet connection.");
        return;
    }

    downloadGifBtn.disabled = true;
    downloadGifBtn.textContent = "Creating GIF...";

    const gif = new GIF({

        workers: 2,
        quality: 10,

        width: canvas.width,
        height: canvas.height,

        workerScript:
            "https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.worker.js"
    });

    let frames = 0;

    const capture = setInterval(() => {

        gif.addFrame(canvas, {
            copy: true,
            delay: 100
        });

        frames++;

        if (frames >= 30) {

            clearInterval(capture);

            gif.on("finished", function (blob) {

                const url = URL.createObjectURL(blob);

                const link = document.createElement("a");

                link.href = url;
                link.download = "Animated_ASCII_Art.gif";

                link.click();

                setTimeout(() => URL.revokeObjectURL(url), 1000);

                downloadGifBtn.disabled = false;
                downloadGifBtn.textContent = "Download Animated GIF";
            });

            gif.render();
        }

    }, 100);

});

// Start Music Reaction
startAudioBtn.addEventListener("click", async () => {
    try {
        audioStream = await navigator.mediaDevices.getUserMedia({
            audio: true
        });

        audioContext = new (window.AudioContext || window.webkitAudioContext)();

        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;

        microphone = audioContext.createMediaStreamSource(audioStream);
        microphone.connect(analyser);

        audioData = new Uint8Array(analyser.frequencyBinCount);

        await audioContext.resume();

        audioActive = true;

        alert("Music Reaction Started!");
    } catch (error) {
        alert("Microphone access denied or unavailable!");
        console.error(error);
    }
});

// Stop Music Reaction
stopAudioBtn.addEventListener("click", async () => {
    audioActive = false;
    audioLevel = 0;

    if (audioStream) {
        audioStream.getTracks().forEach(track => track.stop());
        audioStream = null;
    }

    if (audioContext) {
        await audioContext.close();
        audioContext = null;
    }

    analyser = null;
    microphone = null;

    alert("Music Reaction Stopped!");
});