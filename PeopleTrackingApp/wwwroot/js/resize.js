console.log("resize.js carregado");

function ajustarCanvasProporcional() {
    const container = document.getElementById('video-container');
    const video = document.getElementById('video');
    const output = document.getElementById('output');
    const trajectory = document.getElementById('trajectory');

    if (!container || !video || !output || !trajectory) return;

    // Proporção original da câmera
    const proporcaoOriginal = 4 / 3; // ajuste se necessário
    const largura = container.clientWidth;
    const alturaEsperada = largura / proporcaoOriginal;

    // Mantém o aspecto fixo
    container.style.height = `${alturaEsperada}px`;

    // Redimensiona os canvases
    output.width = largura;
    output.height = alturaEsperada;
    trajectory.width = largura;
    trajectory.height = alturaEsperada;
}

// Sincroniza automaticamente
window.addEventListener('load', ajustarCanvasProporcional);
window.addEventListener('resize', ajustarCanvasProporcional);
document.addEventListener('mouseup', ajustarCanvasProporcional);
