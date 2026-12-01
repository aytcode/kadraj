const byId = id => document.getElementById(id);
const photo = byId("photo");
const frame = byId("frame");
const axes = [byId("x"), byId("y")];
const statusLine = byId("status");
const formats = [
  {name: "Kapak", width: 1600, height: 900, ratio: "16∶9"},
  {name: "Kare", width: 1080, height: 1080, ratio: "1∶1"},
  {name: "Hikâye", width: 1080, height: 1920, ratio: "9∶16"}
];
let stem = "toros";
let activeURL;
let loadSequence = 0;
function draw(canvas, format) {
  const scale = Math.max(format.width / photo.naturalWidth, format.height / photo.naturalHeight);
  const w = format.width / scale;
  const h = format.height / scale;
  const x = (photo.naturalWidth - w) * axes[0].valueAsNumber / 100;
  const y = (photo.naturalHeight - h) * axes[1].valueAsNumber / 100;
  canvas.getContext("2d").drawImage(photo, x, y, w, h, 0, 0, canvas.width, canvas.height);
}
function render() {
  axes.forEach(input => {
    document.querySelector('output[for="' + input.id + '"]').textContent = input.value + "%";
  });
  byId("aim").style.left = axes[0].value + "%";
  byId("aim").style.top = axes[1].value + "%";
  if (photo.complete && photo.naturalWidth) {
    byId("size").textContent = photo.naturalWidth + " × " + photo.naturalHeight;
    formats.forEach(format => draw(format.preview, format));
  }
}
function save(format) {
  if (!photo.complete || !photo.naturalWidth) return;
  const canvas = document.createElement("canvas");
  canvas.width = format.width;
  canvas.height = format.height;
  draw(canvas, format);
  canvas.toBlob(blob => {
    if (!blob) { statusLine.textContent = "PNG oluşturulamadı."; return; }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = stem + "-" + format.width + "x" + format.height + ".png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    statusLine.textContent = format.name + " için PNG hazır.";
  });
}
for (const format of formats) {
  const item = document.createElement("article");
  item.className = "sample";
  item.innerHTML = '<div class="thumb"><canvas aria-hidden="true"></canvas></div><div><b></b><small></small><button>PNG indir</button></div>';
  item.querySelector("b").textContent = format.name + " · " + format.ratio;
  item.querySelector("small").textContent = format.width + " × " + format.height;
  const button = item.querySelector("button");
  button.setAttribute("aria-label", format.name + " için PNG indir");
  button.onclick = () => save(format);
  format.preview = item.querySelector("canvas");
  format.preview.width = 320;
  format.preview.height = Math.round(320 * format.height / format.width);
  byId("formats").append(item);
}
function setPosition(x, y) {
  axes[0].value = x;
  axes[1].value = y;
  render();
}
function point(event) {
  const rect = photo.getBoundingClientRect();
  setPosition(100 * (event.clientX - rect.left) / rect.width, 100 * (event.clientY - rect.top) / rect.height);
}
frame.onpointerdown = event => {
  frame.setPointerCapture(event.pointerId);
  point(event);
};
frame.onpointermove = event => {
  if (frame.hasPointerCapture(event.pointerId)) point(event);
};
axes.forEach(input => input.oninput = render);
byId("reset").onclick = () => setPosition(50, 50);
byId("upload").onclick = () => byId("file").click();
async function loadFile(file) {
  if (!file) return;
  const sequence = ++loadSequence;
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    if (sequence !== loadSequence) { URL.revokeObjectURL(url); return; }
    const previous = activeURL;
    activeURL = url;
    photo.src = url;
    photo.alt = file.name;
    stem = file.name.replace(/\.[^.]+$/, "") || "kadraj";
    byId("filename").textContent = file.name;
    statusLine.textContent = "";
    setPosition(50, 50);
    if (previous) URL.revokeObjectURL(previous);
  } catch {
    URL.revokeObjectURL(url);
    if (sequence === loadSequence) statusLine.textContent = "Görsel açılamadı. Bir PNG, JPEG veya WebP dosyası dene.";
  }
}
byId("file").onchange = event => {
  loadFile(event.target.files[0]);
  event.target.value = "";
};
byId("mat").ondragover = event => event.preventDefault();
byId("mat").ondrop = event => {
  event.preventDefault();
  loadFile(event.dataTransfer.files[0]);
};
byId("copy").onclick = async () => {
  const css = "object-fit: cover; object-position: " + axes[0].value + "% " + axes[1].value + "%;";
  try {
    await navigator.clipboard.writeText(css);
    statusLine.textContent = "CSS kopyalandı.";
  } catch { statusLine.textContent = css; }
};
photo.onload = render;
photo.src = "toros.jpg";
render();
