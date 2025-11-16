console.log("trajectory.js carregado");

const trajectoryCanvas = document.getElementById("trajectory");
const tCtx = trajectoryCanvas.getContext("2d");

let trajetoria = [];
let comprimentoRastro = 400; // comprimento visual do rastro (em pixels)
let tempoRastro = 1; // tempo total para o rastro percorrer todo o comprimento

window.atualizarTrajetoria = function (x, y) {
    const agora = performance.now();
    trajetoria.push({ x, y, timestamp: agora });

    // Remove pontos que ultrapassam o comprimento desejado
    while (calcularComprimentoTotal(trajetoria) > comprimentoRastro) {
        trajetoria.shift();
    }
};

function calcularComprimentoTotal(pontos) {
    let total = 0;
    for (let i = 1; i < pontos.length; i++) {
        const dx = pontos[i].x - pontos[i - 1].x;
        const dy = pontos[i].y - pontos[i - 1].y;
        total += Math.sqrt(dx * dx + dy * dy);
    }
    return total;
}

function desenharTrajetoria() {
    const agora = performance.now();
    tCtx.clearRect(0, 0, trajectoryCanvas.width, trajectoryCanvas.height);

    // Remove pontos conforme o tempo total de vida
    const vidaMax = tempoRastro * 1000;
    trajetoria = trajetoria.filter(p => agora - p.timestamp < vidaMax);

    // Desenha o rastro
    if (trajetoria.length > 1) {
        tCtx.strokeStyle = "yellow";
        tCtx.lineWidth = 3;
        tCtx.beginPath();

        for (let i = 1; i < trajetoria.length; i++) {
            const anterior = trajetoria[i - 1];
            const atual = trajetoria[i];
            tCtx.moveTo(anterior.x, anterior.y);
            tCtx.lineTo(atual.x, atual.y);
        }

        tCtx.stroke();
    }

    requestAnimationFrame(desenharTrajetoria);
}

desenharTrajetoria();
