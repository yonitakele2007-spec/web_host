const PUBLISH_STEPS = [
  { step: 1, percent: 20, text: "Preparing website files — 20%" },
  { step: 2, percent: 40, text: "Checking website structure — 40%" },
  { step: 3, percent: 60, text: "Preparing hosting configuration — 60%" },
  { step: 4, percent: 80, text: "Finalizing website setup — 80%" },
  { step: 5, percent: 100, text: "Completing publishing simulation — 100%" }
];

const state = {
  files: [],
  publishClicks: 0,
  isCompleted: false
};

// DOM Elements
const htmlEl = document.documentElement;
const themeToggleBtn = document.getElementById("theme-toggle");
const profileBtn = document.getElementById("profile-btn");
const profilePopover = document.getElementById("profile-popover");
const closeProfilePopoverBtn = document.getElementById("close-profile-popover");

const dropzone = document.getElementById("dropzone");
const folderInput = document.getElementById("folder-input");
const filesInput = document.getElementById("files-input");
const selectFolderBtn = document.getElementById("select-folder-btn");
const selectFilesBtn = document.getElementById("select-files-btn");
const clearFilesBtn = document.getElementById("clear-files-btn");

const uploadProgressWrap = document.getElementById("upload-progress-wrap");
const uploadProgressLabel = document.getElementById("upload-progress-label");
const uploadProgressPercent = document.getElementById("upload-progress-percent");
const uploadProgressFill = document.getElementById("upload-progress-fill");

const totalFilesCountEl = document.getElementById("total-files-count");
const totalFilesSizeEl = document.getElementById("total-files-size");
const fileListEmptyEl = document.getElementById("file-list-empty");
const fileListEl = document.getElementById("file-list");

const publishCounterEl = document.getElementById("publish-counter");
const publishStepTextEl = document.getElementById("publish-step-text");
const publishPercentEl = document.getElementById("publish-percent");
const publishProgressBarEl = document.getElementById("publish-progressbar");
const publishProgressFillEl = document.getElementById("publish-progress-fill");
const stepChecklistEl = document.getElementById("step-checklist");
const publishWarningEl = document.getElementById("publish-warning");
const publishBtn = document.getElementById("publish-btn");
const publishBtnLabel = document.getElementById("publish-btn-label");
const resetBtn = document.getElementById("reset-btn");

const successModal = document.getElementById("success-modal");
const modalSummaryEl = document.getElementById("modal-summary");
const modalCloseBtn = document.getElementById("modal-close-btn");
const modalCloseIconBtn = document.getElementById("modal-close-icon");
const modalResetBtn = document.getElementById("modal-reset-btn");
const confettiCanvas = document.getElementById("confetti-canvas");

let uploadAnimTimer = null;
let confettiAnimationId = null;

// Theme Handling
function initTheme() {
  const savedTheme = localStorage.getItem("cloudhost-theme");
  const initialTheme = savedTheme === "light" ? "light" : "dark";
  applyTheme(initialTheme);
}

function applyTheme(theme) {
  htmlEl.setAttribute("data-theme", theme);
  localStorage.setItem("cloudhost-theme", theme);
  themeToggleBtn.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
  );
}

themeToggleBtn.addEventListener("click", () => {
  const current = htmlEl.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

// Profile Popover Handling
function toggleProfilePopover(forceOpen) {
  const isOpen = !profilePopover.hidden;
  const nextOpen = typeof forceOpen === "boolean" ? forceOpen : !isOpen;
  profilePopover.hidden = !nextOpen;
  profileBtn.setAttribute("aria-expanded", String(nextOpen));
}

profileBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  toggleProfilePopover();
});

closeProfilePopoverBtn.addEventListener("click", () => {
  toggleProfilePopover(false);
});

document.addEventListener("click", (event) => {
  if (
    !profilePopover.hidden &&
    !profilePopover.contains(event.target) &&
    !profileBtn.contains(event.target)
  ) {
    toggleProfilePopover(false);
  }
});

// Formatting Helpers
function formatBytes(bytes) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, index);
  return `${index === 0 ? value : value.toFixed(1)} ${units[index]}`;
}

function getExtensionBadge(fileName) {
  const parts = fileName.split(".");
  if (parts.length < 2) return "FILE";
  const ext = parts.pop().toUpperCase().slice(0, 4);
  return ext || "FILE";
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// File Upload & Progress Animation
function runUploadAnimation(addedCount) {
  if (uploadAnimTimer) {
    clearInterval(uploadAnimTimer);
  }

  uploadProgressWrap.hidden = false;
  uploadProgressLabel.textContent = `Processing ${addedCount} ${addedCount === 1 ? "file" : "files"}...`;
  uploadProgressPercent.textContent = "0%";
  uploadProgressFill.style.transform = "scaleX(0)";

  let progress = 0;
  uploadAnimTimer = setInterval(() => {
    progress = Math.min(100, progress + 20);
    uploadProgressPercent.textContent = `${progress}%`;
    uploadProgressFill.style.transform = `scaleX(${progress / 100})`;

    if (progress >= 100) {
      clearInterval(uploadAnimTimer);
      uploadAnimTimer = null;
      uploadProgressLabel.textContent = "Files ready for publishing simulation";
      setTimeout(() => {
        if (!uploadAnimTimer) {
          uploadProgressWrap.hidden = true;
        }
      }, 1400);
    }
  }, 75);
}

function addFilesToState(incomingFiles) {
  if (!incomingFiles || incomingFiles.length === 0) return;

  const existingKeys = new Set(
    state.files.map((item) => `${item.displayName}::${item.size}::${item.lastModified}`)
  );

  let addedCount = 0;
  for (const file of incomingFiles) {
    const displayName = file.relativePath || file.webkitRelativePath || file.name;
    const key = `${displayName}::${file.size}::${file.lastModified}`;
    if (!existingKeys.has(key)) {
      existingKeys.add(key);
      state.files.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        displayName,
        size: file.size,
        lastModified: file.lastModified
      });
      addedCount += 1;
    }
  }

  if (addedCount > 0) {
    hideWarning();
    runUploadAnimation(addedCount);
    renderFileList();
  }
}

function removeFileById(id) {
  state.files = state.files.filter((file) => file.id !== id);
  renderFileList();
}

function clearAllFiles() {
  state.files = [];
  folderInput.value = "";
  filesInput.value = "";
  uploadProgressWrap.hidden = true;
  renderFileList();
}

function renderFileList() {
  const totalCount = state.files.length;
  const totalSize = state.files.reduce((sum, item) => sum + item.size, 0);

  totalFilesCountEl.textContent = String(totalCount);
  totalFilesSizeEl.textContent = formatBytes(totalSize);
  clearFilesBtn.disabled = totalCount === 0;

  if (totalCount === 0) {
    fileListEl.hidden = true;
    fileListEmptyEl.hidden = false;
    fileListEl.innerHTML = "";
    return;
  }

  fileListEmptyEl.hidden = true;
  fileListEl.hidden = false;

  fileListEl.innerHTML = state.files
    .map((file) => {
      const safeName = escapeHtml(file.displayName);
      const extBadge = escapeHtml(getExtensionBadge(file.displayName));
      const sizeText = formatBytes(file.size);
      return `
        <li class="file-item">
          <div class="file-info">
            <span class="file-ext-tag">${extBadge}</span>
            <span class="file-name" title="${safeName}">${safeName}</span>
          </div>
          <div class="file-meta">
            <span class="file-size tabular-nums">${sizeText}</span>
            <button
              type="button"
              class="file-remove-btn"
              data-remove-id="${file.id}"
              aria-label="Remove ${safeName}"
              title="Remove file"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </li>
      `;
    })
    .join("");
}

// Recursive Drag-and-Drop Directory Traversal
function readDirectoryEntry(entry, basePath = "") {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file(
        (file) => {
          file.relativePath = basePath ? `${basePath}/${file.name}` : file.name;
          resolve([file]);
        },
        () => resolve([])
      );
      return;
    }

    if (entry.isDirectory) {
      const reader = entry.createReader();
      const collected = [];

      const readBatch = () => {
        reader.readEntries(
          async (entries) => {
            if (!entries.length) {
              resolve(collected);
              return;
            }
            const nextBase = basePath ? `${basePath}/${entry.name}` : entry.name;
            for (const child of entries) {
              const childFiles = await readDirectoryEntry(child, nextBase);
              collected.push(...childFiles);
            }
            readBatch();
          },
          () => resolve(collected)
        );
      };

      readBatch();
      return;
    }

    resolve([]);
  });
}

// Uploader Event Listeners
selectFolderBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  folderInput.click();
});

selectFilesBtn.addEventListener("click", (event) => {
  event.stopPropagation();
  filesInput.click();
});

dropzone.addEventListener("click", (event) => {
  if (event.target.closest("button")) return;
  filesInput.click();
});

dropzone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    if (event.target === dropzone) {
      event.preventDefault();
      filesInput.click();
    }
  }
});

folderInput.addEventListener("change", (event) => {
  addFilesToState(Array.from(event.target.files || []));
  folderInput.value = "";
});

filesInput.addEventListener("change", (event) => {
  addFilesToState(Array.from(event.target.files || []));
  filesInput.value = "";
});

dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropzone.classList.add("is-dragover");
});

dropzone.addEventListener("dragleave", (event) => {
  if (!dropzone.contains(event.relatedTarget)) {
    dropzone.classList.remove("is-dragover");
  }
});

dropzone.addEventListener("drop", async (event) => {
  event.preventDefault();
  dropzone.classList.remove("is-dragover");

  const items = event.dataTransfer?.items;
  if (items && items.length > 0 && typeof items[0].webkitGetAsEntry === "function") {
    const droppedFiles = [];
    const entries = [];
    for (const item of items) {
      if (item.kind === "file") {
        const entry = item.webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
    }
    for (const entry of entries) {
      const files = await readDirectoryEntry(entry);
      droppedFiles.push(...files);
    }
    addFilesToState(droppedFiles);
    return;
  }

  addFilesToState(Array.from(event.dataTransfer?.files || []));
});

fileListEl.addEventListener("click", (event) => {
  const removeBtn = event.target.closest("[data-remove-id]");
  if (!removeBtn) return;
  const id = removeBtn.getAttribute("data-remove-id");
  removeFileById(id);
});

clearFilesBtn.addEventListener("click", () => {
  clearAllFiles();
});

// Publish Simulation Logic (Requires Exactly 5 Clicks)
function showWarning() {
  publishWarningEl.hidden = false;
  publishWarningEl.classList.remove("is-shaking");
  void publishWarningEl.offsetWidth;
  publishWarningEl.classList.add("is-shaking");
}

function hideWarning() {
  publishWarningEl.hidden = true;
}

function renderPublishState() {
  const count = state.publishClicks;
  const currentStep = count > 0 ? PUBLISH_STEPS[count - 1] : null;
  const percent = currentStep ? currentStep.percent : 0;

  publishCounterEl.textContent = `Publishing progress: ${count} / 5`;
  publishPercentEl.textContent = `${percent}%`;
  publishProgressBarEl.setAttribute("aria-valuenow", String(percent));
  publishProgressFillEl.style.transform = `scaleX(${percent / 100})`;

  publishStepTextEl.textContent = currentStep
    ? currentStep.text
    : "Upload your website files and click Publish Website 5 times";

  const stepItems = stepChecklistEl.querySelectorAll("li");
  stepItems.forEach((item) => {
    const stepNum = Number(item.getAttribute("data-step"));
    item.classList.remove("is-done", "is-active");
    if (stepNum < count || state.isCompleted) {
      item.classList.add("is-done");
    } else if (stepNum === count) {
      item.classList.add("is-active");
    }
  });

  if (state.isCompleted) {
    publishBtn.disabled = true;
    publishBtnLabel.textContent = "Published (5 / 5)";
  } else {
    publishBtn.disabled = false;
    publishBtnLabel.textContent = "Publish Website";
  }
}

publishBtn.addEventListener("click", () => {
  if (state.isCompleted) {
    return;
  }

  if (state.files.length === 0) {
    showWarning();
    return;
  }

  hideWarning();
  state.publishClicks += 1;

  if (state.publishClicks >= 5) {
    state.publishClicks = 5;
    state.isCompleted = true;
    renderPublishState();
    openSuccessModal();
    return;
  }

  renderPublishState();
});

function resetSimulation() {
  closeSuccessModal();
  clearAllFiles();
  hideWarning();
  state.publishClicks = 0;
  state.isCompleted = false;
  renderPublishState();
}

resetBtn.addEventListener("click", resetSimulation);
modalResetBtn.addEventListener("click", resetSimulation);

// Success Modal & Confetti Animation
function openSuccessModal() {
  const totalSize = formatBytes(state.files.reduce((sum, item) => sum + item.size, 0));
  modalSummaryEl.textContent = `${state.files.length} ${
    state.files.length === 1 ? "file" : "files"
  } (${totalSize}) prepared · $277.78 USD (approx. 50,000 ETB) simulation`;

  // Restart checkmark SVG draw animation cleanly
  const svg = successModal.querySelector(".success-svg");
  if (svg) {
    const clone = svg.cloneNode(true);
    svg.parentNode.replaceChild(clone, svg);
  }

  successModal.hidden = false;
  modalCloseBtn.focus();
  launchConfetti();
}

function closeSuccessModal() {
  successModal.hidden = true;
  stopConfetti();
}

modalCloseBtn.addEventListener("click", closeSuccessModal);
modalCloseIconBtn.addEventListener("click", closeSuccessModal);

successModal.addEventListener("click", (event) => {
  if (event.target === successModal) {
    closeSuccessModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!successModal.hidden) {
      closeSuccessModal();
    }
    if (!profilePopover.hidden) {
      toggleProfilePopover(false);
    }
  }
});

function launchConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }

  stopConfetti();

  const ctx = confettiCanvas.getContext("2d");
  if (!ctx) return;

  confettiCanvas.width = window.innerWidth;
  confettiCanvas.height = window.innerHeight;

  const colors = ["#6366F1", "#8B5CF6", "#38BDF8", "#22C55E", "#FACC15", "#F472B6"];
  const pieces = Array.from({ length: 130 }, () => ({
    x: Math.random() * confettiCanvas.width,
    y: -20 - Math.random() * 240,
    w: 7 + Math.random() * 6,
    h: 5 + Math.random() * 5,
    vx: (Math.random() - 0.5) * 4.2,
    vy: 2.6 + Math.random() * 4.2,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.16,
    color: colors[Math.floor(Math.random() * colors.length)],
    opacity: 1
  }));

  let frame = 0;

  function tick() {
    frame += 1;
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    let activeCount = 0;
    for (const piece of pieces) {
      piece.x += piece.vx;
      piece.y += piece.vy;
      piece.angle += piece.spin;
      piece.vy += 0.04;

      if (frame > 130) {
        piece.opacity = Math.max(0, piece.opacity - 0.015);
      }

      if (piece.y < confettiCanvas.height + 30 && piece.opacity > 0) {
        activeCount += 1;
        ctx.save();
        ctx.globalAlpha = piece.opacity;
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.angle);
        ctx.fillStyle = piece.color;
        ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
        ctx.restore();
      }
    }

    if (activeCount > 0) {
      confettiAnimationId = requestAnimationFrame(tick);
    } else {
      stopConfetti();
    }
  }

  confettiAnimationId = requestAnimationFrame(tick);
}

function stopConfetti() {
  if (confettiAnimationId) {
    cancelAnimationFrame(confettiAnimationId);
    confettiAnimationId = null;
  }
  const ctx = confettiCanvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }
}

window.addEventListener("resize", () => {
  if (confettiAnimationId) {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
});

// Initialize Application
initTheme();
renderFileList();
renderPublishState();
