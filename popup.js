
const statusBox = document.getElementById("status");
const scanBtn = document.getElementById("scanBtn");
const downloadBtn = document.getElementById("downloadBtn");
const cancelBtn = document.getElementById("cancelBtn");

let mediaItems = [];
let cancelled = false;

function showStatus(message) {
  statusBox.textContent = message;
}

async function getFacebookTab() {
  const tabs = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  const tab = tabs[0];

  if (!tab || !tab.url || !tab.url.includes("facebook.com")) {
    throw new Error("আগে Facebook Page/Profile খুলুন।");
  }

  return tab;
}

scanBtn.addEventListener("click", async () => {
  try {
    showStatus("মিডিয়া খোঁজা হচ্ছে...");
    const tab = await getFacebookTab();

    const response = await chrome.tabs.sendMessage(tab.id, {
      action: "SCAN_MEDIA"
    });

    if (!response || !response.success) {
      throw new Error("মিডিয়া পাওয়া যায়নি।");
    }

    mediaItems = response.items || [];
    showStatus(
      `${response.pageName}\nমোট পাওয়া গেছে: ${mediaItems.length}টি`
    );
  } catch (error) {
    showStatus(error.message);
  }
});

downloadBtn.addEventListener("click", async () => {
  if (!mediaItems.length) {
    showStatus("আগে মিডিয়া খুঁজুন।");
    return;
  }

  cancelled = false;
  let completed = 0;

  for (const item of mediaItems) {
    if (cancelled) break;

    try {
      const filename =
        `Facebook-Media/${item.type}_${completed + 1}`;

      await chrome.runtime.sendMessage({
        action: "DOWNLOAD_FILE",
        url: item.url,
        filename
      });

      completed++;
      showStatus(`ডাউনলোড শুরু হয়েছে: ${completed}/${mediaItems.length}`);
    } catch (error) {
      console.error(error);
    }
  }

  showStatus(
    cancelled
      ? `বন্ধ করা হয়েছে। শুরু হয়েছিল: ${completed}টি`
      : `ডাউনলোড শুরু সম্পন্ন: ${completed}টি`
  );
});

cancelBtn.addEventListener("click", () => {
  cancelled = true;
  showStatus("ডাউনলোড বন্ধের অনুরোধ পাঠানো হয়েছে।");
});
