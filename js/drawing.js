
const canvas = document.getElementById("canvas");
let context = canvas.getContext("2d");
context.fillStyle = "white";
context.fillRect(0, 0, canvas.width, canvas.height);




let restore_array = [];
let index = 0;
let start_background_color = "white";
let draw_color = "black";
let draw_width = "2";
let is_drawing = false;
let current_tool = "brush";

function useBrush() { current_tool = "brush"; }
function useFill()  { current_tool = "fill"; }

restore_array.push(context.getImageData(0, 0, canvas.width, canvas.height));
index = 1;

function change_color(element) {
    draw_color = element.style.background;
}

canvas.addEventListener("pointerdown", start, false);
canvas.addEventListener("pointermove", draw, false);
canvas.addEventListener("pointerup", stop, false);
canvas.addEventListener("pointercancel", stop, false);


const penSize = document.getElementById("pen-size");
const penSizeValue = document.getElementById("pen-size-value");

penSize.addEventListener("input", () => {
    penSizeValue.textContent = penSize.value;
});

let lastX = 0;
let lastY = 0;

function getPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (event.clientX - rect.left) * (canvas.width / rect.width),
        y: (event.clientY - rect.top) * (canvas.height / rect.height)
    };
}

function saveState() {
    restore_array = restore_array.slice(0, index + 1);
    restore_array.push(context.getImageData(0, 0, canvas.width, canvas.height));
    index = restore_array.length - 1;
}


function start(event) {
    const pos = getPos(event);
    event.preventDefault();

    if (current_tool === "fill") {
        const changed = floodFill(context, pos.x, pos.y, colorToRgba(draw_color), 55);
        if (changed) saveState();
        return;
    }

    canvas.setPointerCapture(event.pointerId);
    is_drawing = true;
    lastX = pos.x;
    lastY = pos.y;
}

function draw(event) {
    if (!is_drawing) return;

    const pos = getPos(event);
    const pressure = event.pressure > 0 ? event.pressure : 0.5;

    context.beginPath();
    context.moveTo(lastX, lastY);
    context.lineTo(pos.x, pos.y);
    context.strokeStyle = draw_color;
    context.lineWidth = draw_width * pressure * 2; 
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke();

    lastX = pos.x;
    lastY = pos.y;

    event.preventDefault();
}

function stop(event) {
    if (!is_drawing) return;
    is_drawing = false;
    event.preventDefault();
    saveState();
}

//clear//
function clearCanvas() {
    context.fillStyle = start_background_color;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillRect(0, 0, canvas.width, canvas.height);

    restore_array = [context.getImageData(0, 0, canvas.width, canvas.height)];
    index = 0;
}

//eraser//
function useEraser() {
    current_tool = "brush";
    draw_color = start_background_color;
}


// fill //
function colorsMatch(a, b, tolerance) {
    return (
        Math.abs(a[0] - b[0]) <= tolerance &&
        Math.abs(a[1] - b[1]) <= tolerance &&
        Math.abs(a[2] - b[2]) <= tolerance &&
        Math.abs(a[3] - b[3]) <= tolerance
    );
}

function floodFill(ctx, startX, startY, fillColor, tolerance = 32) {
    const { width, height } = ctx.canvas;
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;

    startX = Math.floor(startX);
    startY = Math.floor(startY);
    if (startX < 0 || startY < 0 || startX >= width || startY >= height) return false;

    const s = (startY * width + startX) * 4;
    const target = [data[s], data[s + 1], data[s + 2], data[s + 3]];

    if (colorsMatch(target, fillColor, 0)) return false;

    const visited = new Uint8Array(width * height); 
    const stack = [[startX, startY]];

    while (stack.length) {
        const [x, y] = stack.pop();
        if (x < 0 || x >= width || y < 0 || y >= height) continue;

        const p = y * width + x;
        if (visited[p]) continue;
        visited[p] = 1;

        const i = p * 4;
        const current = [data[i], data[i + 1], data[i + 2], data[i + 3]];
        if (!colorsMatch(current, target, tolerance)) continue;

        data[i] = fillColor[0];
        data[i + 1] = fillColor[1];
        data[i + 2] = fillColor[2];
        data[i + 3] = fillColor[3];

        stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }

    ctx.putImageData(imageData, 0, 0);
    return true;
}

function hexToRgba(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}


function colorToRgba(color) {
    const c = document.createElement("canvas").getContext("2d");
    c.fillStyle = color;
    return hexToRgba(c.fillStyle);
}

//undo/ redo//
document.addEventListener("keydown", (event) => {
    const isUndo = (event.ctrlKey || event.metaKey) && event.key === "z" && !event.shiftKey;
    const isRedo = ((event.ctrlKey || event.metaKey) && event.key === "y") ||
                   ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === "z");

    if (isUndo) {
        event.preventDefault();
        undo();
    } else if (isRedo) {
        event.preventDefault();
        redo();
    }
});

function undo() {
    if (index > 0) {
        index -= 1;
        context.putImageData(restore_array[index], 0, 0);
    }
}

function redo() {
    if (index < restore_array.length - 1) {
        index += 1;
        context.putImageData(restore_array[index], 0, 0);
    }
}
//save
function saveImage() {
    const canvas = document.getElementById("canvas");
    const dataURL = canvas.toDataURL();
    const link = document.createElement("a");
    link.href = dataURL;
    link.download = `shawshad-${Date.now()}.png`;
    link.click();
}