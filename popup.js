
const scanBtn = document.getElementById("scanBtn");
const downloadBtn = document.getElementById("downloadBtn");
const cancelBtn = document.getElementById("cancelBtn");
const status = document.getElementById("status");

let mediaItems = [];
let cancelled = false;

function showStatus(message) {
  status.textContent = message;
}

function renderMedia(items) {
  const videos = items.filter(item => item.type === "video");
  const images = items.filter(item => item.type === "image");

  let panel = document.getElementById("mediaSummary");

  if (!panel) {
    panel = document.createElement("div");
    panel.id = "mediaSummary";
    status.insertAdjacentElement("afterend", panel);
  }

  panel.innerHTML = `
    <div style="margin-top:12px;padding:12px;background:#252525;border-radius:8px;color:white">
      <h3>🎬 ভিডিও: ${videos.length}টি</h3>
      <h3>🖼️ ছবি: ${images.length}টি</h3>
      <hr>
      <b>ভিডিও তালিকা</b>
      <div>${videos.map((item, i) =>
        `<p>${i + 1}. ${escapeHTML(item.title)}</p>`
      ).join("") || "<p>কোনো সরাসরি ভিডিও URL পাওয়া যায়নি।</p>"}</div>
      <hr>
      <b>ছবি তালিকা</b>
      <div>${images.map((item, i) =>
        `<p>${i + 1}. ${escapeHTML(item.title)}</p>`
      ).join("") || "<p>কোনো ছবি পাওয়া যায়নি।</p>"}</div>
    </div>
  `;
}

function escapeHTML(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

scanBtn.addEventListener("click", async () => {
  showStatus("মিডিয়া খোঁজা হচ্ছে...");

  try {
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true
    });

    const response = await chrome.tabs.sendMessage(tab.id, {
      action: "SCAN_MEDIA"
    });

    if (!response || !response.success) {
      showStatus("মিডিয়া খুঁজে পাওয়া যায়নি।");
      return;
    }

    mediaItems = response.items || [];

    renderMedia(mediaItems);

    const videos = mediaItems.filter(item => item.type === "video").length;
    const images = mediaItems.filter(item => item.type === "image").length;

    showStatus(
      `পেজ: ${response.pageName}\nমোট মিডিয়া: ${mediaItems.length}টি\nভিডিও: ${videos}টি | ছবি: ${images}টি`
    );
  } catch (error) {
    showStatus("সমস্যা: " + error.message);
  }
});

downloadBtn.addEventListener("click", () => {
  showStatus("এই সংস্করণে ডাউনলোড সাময়িকভাবে বন্ধ রাখা হয়েছে।");
});

cancelBtn.addEventListener("click", () => {
  cancelled = true;
  showStatus("কাজ বন্ধ করা হয়েছে।");
});
