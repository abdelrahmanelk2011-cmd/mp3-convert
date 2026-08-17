const { createFFmpeg, fetchFile } = FFmpeg;
const ffmpeg = createFFmpeg({
  log: false,
  corePath: "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js"
});

const input = document.getElementById("fileInput");
const choose = document.getElementById("chooseBtn");
const drop = document.getElementById("dropZone");
const panel = document.getElementById("filePanel");
const nameEl = document.getElementById("fileName");
const sizeEl = document.getElementById("fileSize");
const remove = document.getElementById("removeBtn");
const convert = document.getElementById("convertBtn");
const quality = document.getElementById("quality");
const progressBox = document.getElementById("progressBox");
const progress = document.getElementById("progress");
const percent = document.getElementById("percent");
const status = document.getElementById("status");
const download = document.getElementById("downloadBtn");
const error = document.getElementById("error");

let selectedFile = null;
let objectUrl = null;

choose.onclick = () => input.click();
input.onchange = () => setFile(input.files[0]);

["dragenter","dragover"].forEach(e => drop.addEventListener(e, ev => {
  ev.preventDefault(); drop.classList.add("drag");
}));
["dragleave","drop"].forEach(e => drop.addEventListener(e, ev => {
  ev.preventDefault(); drop.classList.remove("drag");
}));
drop.addEventListener("drop", ev => setFile(ev.dataTransfer.files[0]));

function setFile(file) {
  error.classList.add("hidden");
  download.classList.add("hidden");
  if (!file) return;
  if (file.type !== "video/mp4" && !file.name.toLowerCase().endsWith(".mp4")) {
    showError("Please choose an MP4 file.");
    return;
  }
  selectedFile = file;
  nameEl.textContent = file.name;
  sizeEl.textContent = formatBytes(file.size);
  panel.classList.remove("hidden");
  drop.classList.add("hidden");
}

remove.onclick = reset;

function reset() {
  selectedFile = null;
  input.value = "";
  panel.classList.add("hidden");
  drop.classList.remove("hidden");
  progressBox.classList.add("hidden");
  download.classList.add("hidden");
  if (objectUrl) URL.revokeObjectURL(objectUrl);
}

convert.onclick = async () => {
  if (!selectedFile) return;
  convert.disabled = true;
  progressBox.classList.remove("hidden");
  download.classList.add("hidden");
  progress.style.width = "2%";
  percent.textContent = "2%";
  status.textContent = "Loading converter...";

  try {
    if (!ffmpeg.isLoaded()) await ffmpeg.load();

    ffmpeg.setProgress(({ ratio }) => {
      const pct = Math.max(2, Math.min(99, Math.round(ratio * 100)));
      progress.style.width = pct + "%";
      percent.textContent = pct + "%";
      status.textContent = "Converting...";
    });

    const inputName = "input.mp4";
    const outputName = "output.mp3";
    ffmpeg.FS("writeFile", inputName, await fetchFile(selectedFile));

    status.textContent = "Converting...";
    const bitrate = quality.value + "k";
    await ffmpeg.run("-i", inputName, "-vn", "-b:a", bitrate, "-ar", "44100", "-ac", "2", outputName);

    const data = ffmpeg.FS("readFile", outputName);
    const blob = new Blob([data.buffer], { type: "audio/mpeg" });
    objectUrl = URL.createObjectURL(blob);

    download.href = objectUrl;
    download.download = selectedFile.name.replace(/\.mp4$/i, "") + ".mp3";
    download.classList.remove("hidden");

    progress.style.width = "100%";
    percent.textContent = "100%";
    status.textContent = "Conversion complete!";
  } catch (e) {
    console.error(e);
    showError("Conversion failed. Try another MP4 file or refresh the page.");
  } finally {
    convert.disabled = false;
  }
};

function showError(msg) {
  error.textContent = msg;
  error.classList.remove("hidden");
}

function formatBytes(bytes) {
  if (!bytes) return "0 B";
  const units = ["B","KB","MB","GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024,i)).toFixed(i ? 1 : 0)} ${units[i]}`;
}