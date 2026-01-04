// Default output size for HTML to image conversion
const boxWidth = 800;
const boxHeight = 600;

document.getElementById("upload-box").addEventListener("dragover", function (e) {
  e.preventDefault();
  this.style.borderColor = "#007bff";
});

document.getElementById("upload-box").addEventListener("dragleave", function () {
  this.style.borderColor = "#888";
});

document.getElementById("upload-box").addEventListener("drop", function (e) {
  e.preventDefault();
  this.style.borderColor = "#888";
  handleFiles(e.dataTransfer.files);
});

// Allow multiple file selection
const fileInput = document.getElementById('fileInput');
fileInput.setAttribute('multiple', 'multiple');

// Update drag-and-drop and file input logic to handle multiple files
function handleFiles(files) {
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if ((file.type === "text/html") || (file.name && file.name.toLowerCase().endsWith(".html"))) {
      // Handle HTML file
      const reader = new FileReader();
      reader.onload = function (event) {
        let hiddenDiv = document.createElement("div");
        hiddenDiv.style.position = "fixed";
        hiddenDiv.style.left = "-9999px";
        hiddenDiv.style.top = "-9999px";
        hiddenDiv.style.background = "white";
        hiddenDiv.style.width = boxWidth + "px";
        hiddenDiv.style.height = boxHeight + "px";
        hiddenDiv.style.overflow = "hidden";
        hiddenDiv.innerHTML = event.target.result;
        document.body.appendChild(hiddenDiv);
        setTimeout(() => {
          window.html2canvas(hiddenDiv, {width: boxWidth, height: boxHeight, windowWidth: boxWidth, windowHeight: boxHeight}).then((canvas) => {
            // Fit the rendered HTML into the box, preserving aspect ratio
            let scale = Math.min(boxWidth / canvas.width, boxHeight / canvas.height);
            let targetWidth = Math.round(canvas.width * scale);
            let targetHeight = Math.round(canvas.height * scale);
            const finalCanvas = document.createElement("canvas");
            finalCanvas.width = boxWidth;
            finalCanvas.height = boxHeight;
            const ctx = finalCanvas.getContext("2d");
            ctx.fillStyle = "white";
            ctx.fillRect(0, 0, boxWidth, boxHeight);
            ctx.drawImage(canvas, (boxWidth - targetWidth) / 2, (boxHeight - targetHeight) / 2, targetWidth, targetHeight);
            const pngUrl = finalCanvas.toDataURL("image/png");
            const previewItem = document.createElement("div");
            previewItem.className = "preview-item";
            const image = document.createElement("img");
            image.src = pngUrl;
            image.dataset.filename = file.name.replace(/\.[^/.]+$/, "") + ".png";
            image.style.width = boxWidth + "px";
            image.style.height = boxHeight + "px";
            image.style.objectFit = "contain";
            image.style.display = "block";
            image.style.background = "white";
            const downloadBtn = document.createElement("button");
            downloadBtn.textContent = "Download";
            downloadBtn.onclick = () => {
              const link = document.createElement("a");
              link.href = pngUrl;
              link.download = image.dataset.filename;
              link.click();
            };
            const deleteBtn = document.createElement("button");
            deleteBtn.textContent = "Delete";
            deleteBtn.className = "delete-btn";
            deleteBtn.onclick = () => { previewItem.remove(); updateDownloadAllButton(); };
            const buttonRow = document.createElement("div");
            buttonRow.className = "button-row";
            buttonRow.appendChild(downloadBtn);
            buttonRow.appendChild(deleteBtn);
            previewItem.appendChild(image);
            previewItem.appendChild(buttonRow);
            const downloadList = document.getElementById("downloadlist");
            downloadList.insertBefore(previewItem, downloadList.firstChild);
            document.body.removeChild(hiddenDiv);
            updateDownloadAllButton();
          });
        }, 100);
      };
      reader.readAsText(file);
    } else if (file.type.startsWith("image/")) {
      // Handle image file
      const reader = new FileReader();
      reader.onload = function (event) {
        const img = new Image();
        img.src = event.target.result;
        img.onload = function () {
          // For preview: fit in box, keep aspect ratio
          const previewItem = document.createElement("div");
          previewItem.className = "preview-item";
          const image = document.createElement("img");
          image.src = event.target.result;
          image.dataset.filename = file.name.replace(/\.[^/.]+$/, "") + ".png";
          image.style.width = "600px";
          image.style.maxWidth = "100%";
          image.style.height = "auto";
          image.style.objectFit = "contain";
          image.style.display = "block";
          image.style.background = "white";
          image.style.margin = "0 auto 20px auto";
          image.style.boxShadow = "0 0 10px rgba(0,0,0,0.08)";
          // For download: original size and aspect ratio
          const downloadBtn = document.createElement("button");
          downloadBtn.textContent = "Download";
          downloadBtn.onclick = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "white";
            ctx.fillRect(0, 0, img.width, img.height);
            ctx.drawImage(img, 0, 0, img.width, img.height);
            const pngUrl = canvas.toDataURL("image/png");
            const link = document.createElement("a");
            link.href = pngUrl;
            link.download = image.dataset.filename;
            link.click();
          };
          const deleteBtn = document.createElement("button");
          deleteBtn.textContent = "Delete";
          deleteBtn.className = "delete-btn";
          deleteBtn.onclick = () => { previewItem.remove(); updateDownloadAllButton(); };
          const buttonRow = document.createElement("div");
          buttonRow.className = "button-row";
          buttonRow.appendChild(downloadBtn);
          buttonRow.appendChild(deleteBtn);
          previewItem.appendChild(image);
          previewItem.appendChild(buttonRow);
          document.getElementById("downloadlist").appendChild(previewItem);
          updateDownloadAllButton();
        };
      };
      reader.readAsDataURL(file);
    }
  }
}

document.getElementById("newConversion").addEventListener("click", () => {
  document.getElementById("fileInput").value = "";
  // Remove all previews and downloads
  const preview = document.getElementById("preview");
  if (preview) preview.innerHTML = "";
  const downloadlist = document.getElementById("downloadlist");
  if (downloadlist) downloadlist.innerHTML = "";
  updateDownloadAllButton();
});

fileInput.addEventListener('change', function(e) {
  handleFiles(e.target.files);
});

// Enable/disable the "Download All" button based on previews and implement zipping logic
function updateDownloadAllButton() {
  const btn = document.getElementById('downloadAllBtn');
  if (!btn) return;
  const count = document.querySelectorAll('#downloadlist .preview-item img').length;
  btn.disabled = count === 0;
}

document.getElementById('downloadAllBtn')?.addEventListener('click', async function() {
  const items = Array.from(document.querySelectorAll('#downloadlist .preview-item img'));
  if (items.length === 0) return;
  if (typeof JSZip === 'undefined') {
    alert('Failed to create zip: JSZip library not loaded.');
    return;
  }
  const zip = new JSZip();
  const folder = zip.folder('convertly-downloads');
  await Promise.all(items.map(async (img, idx) => {
    try {
      const res = await fetch(img.src);
      const blob = await res.blob();
      let filename = img.dataset.filename || `image-${idx+1}.png`;
      if (!/\.[a-zA-Z0-9]+$/.test(filename)) filename += '.png';
      folder.file(filename, blob);
    } catch (e) {
      console.error('Failed to fetch image for zip', e);
    }
  }));
  const content = await zip.generateAsync({type:'blob'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content);
  link.download = 'convertly-downloads.zip';
  link.click();
  URL.revokeObjectURL(link.href);
});

// Initialize state on load
updateDownloadAllButton();
