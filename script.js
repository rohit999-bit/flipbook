import * as pdfjsLib from "./pdf.mjs";
pdfjsLib.GlobalWorkerOptions.workerSrc = "./pdf.worker.mjs";

const bookContainer = document.getElementById("book");

/* ------------------
   STATE
------------------ */
let zoomLevel = 1;
let translateX = 0;
let translateY = 0;
let isDragging = false;
let startX = 0;
let startY = 0;
let panEnabled = false;

/* ------------------
   PAGE FLIP INIT
------------------ */
const pageFlip = new St.PageFlip(bookContainer, {
  width: 600,
  height: 800,
  size: "fixed",
  showCover: true
});

/* ------------------
   PDF RENDER (ONE TIME, HIGH QUALITY)
------------------ */
const RENDER_SCALE = 4;

async function initBook() {
  const pdf = await pdfjsLib.getDocument("book.pdf").promise;
  const pages = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: RENDER_SCALE });

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");

    canvas.width = viewport.width;
    canvas.height = viewport.height;

    await page.render({
      canvasContext: ctx,
      viewport
    }).promise;

    const wrapper = document.createElement("div");
    wrapper.appendChild(canvas);
    pages.push(wrapper);
  }

  pageFlip.loadFromHTML(pages);
}

initBook();

/* ------------------
   TRANSFORM APPLY
------------------ */
function applyTransform() {
  bookContainer.style.transform =
    `scale(${zoomLevel}) translate(${translateX}px, ${translateY}px)`;
}

/* ------------------
   ZOOM CONTROLS
------------------ */
window.zoomIn = () => {
  zoomLevel += 0.1;
  if (zoomLevel > 1) panEnabled = true;
  applyTransform();
};

window.zoomOut = () => {
  zoomLevel = Math.max(1, zoomLevel - 0.1);
  if (zoomLevel === 1) {
    translateX = 0;
    translateY = 0;
    panEnabled = false;
  }
  applyTransform();
};

window.resetZoom = () => {
  zoomLevel = 1;
  translateX = 0;
  translateY = 0;
  panEnabled = false;
  applyTransform();
};

/* ------------------
   PAN (HAND TOOL)
------------------ */
bookContainer.addEventListener("mousedown", (e) => {
  if (!panEnabled) return; // 🔥 flip mode

  e.preventDefault();
  e.stopPropagation();

  isDragging = true;
  bookContainer.classList.add("dragging");

  startX = e.clientX - translateX;
  startY = e.clientY - translateY;
});

window.addEventListener("mousemove", (e) => {
  if (!isDragging) return;

  translateX = e.clientX - startX;
  translateY = e.clientY - startY;
  applyTransform();
});

window.addEventListener("mouseup", () => {
  isDragging = false;
  bookContainer.classList.remove("dragging");
});
