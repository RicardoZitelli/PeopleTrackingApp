console.log("tracking.js carregado");

// Função utilitária para carregar scripts dinamicamente
function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = src;
        script.async = true;
        script.onload = () => {
            console.log(`✅ Script carregado: ${src}`);
            resolve();
        };
        script.onerror = () => reject(new Error(`Erro ao carregar script: ${src}`));
        document.head.appendChild(script);
    });
}

// Função principal: inicia tudo somente quando a webcam estiver pronta
async function iniciarRastreamento() {
    const video = document.getElementById("video");
    const canvas = document.getElementById("output");
    const ctx = canvas.getContext("2d");

    // Inicia a webcam primeiro
    console.log("🎥 Solicitando permissão da webcam...");
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = stream;

    // Espera o vídeo começar
    await new Promise((resolve) => {
        video.onloadedmetadata = () => {
            video.play();
            console.log("📸 Webcam inicializada.");
            resolve();
        };
    });

    // Carrega as bibliotecas depois que a câmera estiver ativa
    console.log("⚙️ Carregando bibliotecas TensorFlow e MediaPipe...");
    await Promise.all([
        loadScript("https://cdn.jsdelivr.net/npm/@tensorflow/tfjs"),
        loadScript("https://cdn.jsdelivr.net/npm/@tensorflow-models/pose-detection"),
        loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/pose"),
        loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/hands")
    ]);
    console.log("Bibliotecas carregadas com sucesso.");

    // Inicializa os detectores
    const poseDetector = await poseDetection.createDetector(
        poseDetection.SupportedModels.BlazePose,
        {
            runtime: "mediapipe",
            modelType: "full",
            solutionPath: "https://cdn.jsdelivr.net/npm/@mediapipe/pose"
        }
    );

    const hands = new Hands({
        locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
    });
    hands.setOptions({
        maxNumHands: 2,
        modelComplexity: 1,
        minDetectionConfidence: 0.6,
        minTrackingConfidence: 0.6,
    });

    let resultadosMao = null;
    hands.onResults((results) => {
        resultadosMao = results;
    });

    // Função auxiliar: calcular bounding boxes das mãos
    function obterBoundingBoxesDasMaos() {
        const boxes = [];
        if (!resultadosMao || !resultadosMao.multiHandLandmarks) return boxes;

        for (const landmarks of resultadosMao.multiHandLandmarks) {
            let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
            for (const p of landmarks) {
                minX = Math.min(minX, p.x);
                minY = Math.min(minY, p.y);
                maxX = Math.max(maxX, p.x);
                maxY = Math.max(maxY, p.y);
            }
            const margin = 0.05;
            boxes.push({
                minX: Math.max(0, minX - margin),
                minY: Math.max(0, minY - margin),
                maxX: Math.min(1, maxX + margin),
                maxY: Math.min(1, maxY + margin)
            });
        }
        return boxes;
    }

    const conexoesMao = [
        [0, 1], [1, 2], [2, 3], [3, 4],
        [0, 5], [5, 6], [6, 7], [7, 8],
        [5, 9], [9, 10], [10, 11], [11, 12],
        [9, 13], [13, 14], [14, 15], [15, 16],
        [13, 17], [17, 18], [18, 19], [19, 20],
        [0, 17]
    ];

    // Loop principal de detecção
    async function detectar() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Espelha o vídeo
        ctx.save();
        ctx.scale(-1, 1);
        ctx.translate(-canvas.width, 0);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        ctx.restore();

        const poses = await poseDetector.estimatePoses(video);
        await hands.send({ image: video });

        const maoBoxes = obterBoundingBoxesDasMaos();

        if (poses.length > 0) {
            const pose = poses[0];

            for (const kp of pose.keypoints) {
                if (!kp || !kp.name) continue;
                const normalizedX = kp.x / video.videoWidth;
                const normalizedY = kp.y / video.videoHeight;

                // Ignora pulsos e mãos
                if (kp.name === "left_wrist" || kp.name === "right_wrist") continue;
                const dentroDaMao = maoBoxes.some(box =>
                    normalizedX >= box.minX &&
                    normalizedX <= box.maxX &&
                    normalizedY >= box.minY &&
                    normalizedY <= box.maxY
                );
                if (dentroDaMao) continue;

                const mirroredX = canvas.width - (normalizedX * canvas.width);
                const posY = normalizedY * canvas.height;
                ctx.beginPath();
                ctx.arc(mirroredX, posY, 4, 0, 2 * Math.PI);
                ctx.fillStyle = "red";
                ctx.fill();
            }

            // Centro da testa → envia para trajetória
            const leftEye = pose.keypoints.find(p => p.name === "left_eye");
            const rightEye = pose.keypoints.find(p => p.name === "right_eye");
            if (leftEye && rightEye && typeof atualizarTrajetoria === "function") {
                const centerX = (leftEye.x + rightEye.x) / 2;
                const mirroredCenterX = canvas.width - (centerX / video.videoWidth * canvas.width);
                const centerY = ((leftEye.y + rightEye.y) / 2 - 50) / video.videoHeight * canvas.height;
                atualizarTrajetoria(mirroredCenterX, centerY);
            }
        }

        // Mãos (azul com linhas)
        if (resultadosMao && resultadosMao.multiHandLandmarks) {
            for (const landmarks of resultadosMao.multiHandLandmarks) {
                // Linhas
                ctx.strokeStyle = "rgba(0, 150, 255, 0.6)";
                ctx.lineWidth = 2;
                for (const [start, end] of conexoesMao) {
                    const a = landmarks[start];
                    const b = landmarks[end];
                    if (a && b) {
                        const x1 = canvas.width - (a.x * canvas.width);
                        const y1 = a.y * canvas.height;
                        const x2 = canvas.width - (b.x * canvas.width);
                        const y2 = b.y * canvas.height;
                        ctx.beginPath();
                        ctx.moveTo(x1, y1);
                        ctx.lineTo(x2, y2);
                        ctx.stroke();
                    }
                }

                // Pontos
                for (const point of landmarks) {
                    const mirroredX = canvas.width - (point.x * canvas.width);
                    const posY = point.y * canvas.height;
                    ctx.beginPath();
                    ctx.arc(mirroredX, posY, 4, 0, 2 * Math.PI);
                    ctx.fillStyle = "blue";
                    ctx.fill();
                }
            }
        }

        requestAnimationFrame(detectar);
    }

    detectar();
}

// Só inicia tudo após o DOM e a webcam estarem prontos
window.addEventListener("load", () => {
    console.log("🌐 Página carregada, aguardando inicialização da webcam...");
    iniciarRastreamento().catch(err => console.error("Erro no rastreamento:", err));
});
