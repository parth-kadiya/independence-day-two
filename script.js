// script.js
document.addEventListener("DOMContentLoaded", () => {
  // --- Element references ---
  const fileInput = document.getElementById("file-input");
  const fileText = document.querySelector(".file-text");
  const cropModal = document.getElementById("crop-modal");
  const modalImage = document.getElementById("modal-image-preview");
  const continueBtn = document.getElementById("continue-btn");
  const closeBtn = document.querySelector(".close-modal");
  const croppedPreview = document.getElementById("cropped-preview");
  const downloadBtn = document.getElementById("download-btn");

  function showGenerating() {
    downloadBtn.textContent = "Generating…";
    downloadBtn.disabled = true;
    downloadBtn.style.opacity = 0.6;
  }

  function showGenerate() {
    downloadBtn.textContent = "Generate Video";
    downloadBtn.disabled = false;
    downloadBtn.style.opacity = 1;
  }

  const certCanvas = document.getElementById("certificateCanvas");
  const certCtx = certCanvas.getContext("2d");
  const certVideo = document.getElementById("certificateVideo");

  let cropper = null;
  let highResPhotoDataURL = null;
  let userNameText = "";

  function isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  fileInput.addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;
    const name = file.name;
    fileText.textContent = (name.length > 20) ? name.slice(0,10) + "..." + name.slice(-7) : name;
    if (!/^image\/(jpe?g|png)$/.test(file.type)) {
      alert("Please select a JPG or PNG file.");
      fileInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = evt => {
      modalImage.src = evt.target.result;
      cropModal.style.display = "flex";
      if (cropper) cropper.destroy();
      cropper = new Cropper(modalImage, {
        aspectRatio: 1,
        viewMode: 1,
        autoCropArea: 1,
        zoomable: true,
        background: false,
        movable: true
      });
    };
    reader.readAsDataURL(file);
  });

  closeBtn.addEventListener("click", () => {
    cropModal.style.display = "none";
    if (cropper) { cropper.destroy(); cropper = null; }
    fileInput.value = "";
    fileText.textContent = "No photo chosen";
    const pctx = croppedPreview.getContext("2d");
    pctx.clearRect(0,0, croppedPreview.width, croppedPreview.height);
    croppedPreview.style.display = "none";
  });

  continueBtn.addEventListener("click", () => {
    if (!cropper) return;
    const cropSize = isMobile() ? 300 : 600;
    const highResCanvas = cropper.getCroppedCanvas({ width: cropSize, height: cropSize });
    highResPhotoDataURL = highResCanvas.toDataURL("image/png");
    const square = cropper.getCroppedCanvas({ width: 300, height: 300 });
    const circle = document.createElement("canvas");
    circle.width = circle.height = 300;
    const ctx = circle.getContext("2d");
    ctx.beginPath();
    ctx.arc(150,150,150, 0, Math.PI*2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(square, 0, 0);
    const pctx = croppedPreview.getContext("2d");
    pctx.clearRect(0,0,150,150);
    pctx.drawImage(circle, 0, 0, 150, 150);
    croppedPreview.style.display = "block";
    cropper.destroy();
    cropper = null;
    cropModal.style.display = "none";
  });

  downloadBtn.addEventListener("click", () => {
    if (!highResPhotoDataURL) {
      alert("Please crop your photo first.");
      return;
    }
    const rawName = document.querySelector('input[name="name"]').value.trim();
    if (!rawName) {
      alert("Please enter your name.");
      return;
    }
    userNameText = rawName.toUpperCase();
    showGenerating();
    buildAndRecordCertificateVideo();
  });

  function buildAndRecordCertificateVideo() {
    if (certVideo.readyState < 4) {
      certVideo.addEventListener("canplaythrough", startRecording, { once: true });
      certVideo.load();
    } else {
      startRecording();
    }
  }

  function startRecording() {
    certVideo.muted = false;
    if (isMobile()) {
      certVideo.volume = 0.1;
    }
    certVideo.currentTime = 0;
    certVideo.play();

    const overlayImg = new Image();
    overlayImg.src = highResPhotoDataURL;
    overlayImg.onload = () => {
      const frameRate = isMobile() ? 15 : 30;
      const canvasStream = certCanvas.captureStream(frameRate);
      const videoAudioTracks = certVideo.captureStream().getAudioTracks();
      videoAudioTracks.forEach(track => {
        canvasStream.addTrack(track);
      });

      const videoBitsPerSecond = isMobile() ? 1000000 : 2000000;
      const recorder = new MediaRecorder(canvasStream, {
        mimeType: 'video/mp4; codecs="avc1.42E01E, mp4a.40.2"',
        videoBitsPerSecond: videoBitsPerSecond
      });

      recorder.onerror = e => {
        console.error("MediaRecorder error:", e);
        alert("Video generate karte waqt error aaya. Console check karo.");
      };

      const chunks = [];
      recorder.ondataavailable = e => {
        if (e.data.size) chunks.push(e.data);
      };

      recorder.onstop = () => {
        showGenerate();
        const blob = new Blob(chunks, { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "My_Certificate.mp4";
        a.click();
        URL.revokeObjectURL(url);
        document.body.removeChild(a);
      };

      recorder.start();

      certVideo.addEventListener("ended", () => {
        if (recorder.state === "recording") {
          recorder.stop();
        }
      }, { once: true });

      function drawFrame() {
        if (certVideo.ended) return;
        certCtx.clearRect(0, 0, certCanvas.width, certCanvas.height);
        certCtx.drawImage(certVideo, 0, 0, certCanvas.width, certCanvas.height);
        certCtx.save();
        const p = { x: 620, y: 425, r: 300 };
        certCtx.beginPath();
        certCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        certCtx.closePath();
        certCtx.clip();
        certCtx.drawImage(overlayImg, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        certCtx.restore();
        certCtx.font = "bold 70px 'Montserrat', sans-serif";
        certCtx.fillStyle = "#274245";
        certCtx.textAlign = "center";
        certCtx.fillText(userNameText, 620, 870);
        requestAnimationFrame(drawFrame);
      }
      drawFrame();
    };
  }
});