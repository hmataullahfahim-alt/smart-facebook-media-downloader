
const statusBox = document.getElementById("status");
const scanBtn = document.getElementById("scanBtn");
const downloadBtn = document.getElementById("downloadBtn");
const cancelBtn = document.getElementById("cancelBtn");

let mediaItems = [];
let cancelled = false;

function showStatus(message) {
  statusBox.textContent = message;
}

function safeName(value) {
  return String(value || "Untitled")
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/[. ]+$/g, "")
    .trim()
    .slice(0, 100) || "Untitled";
}

function getExtension(item) {
  try {
    const url = new URL(item.url);
    const ext = url.pathname.match(/\.(mp4|jpg|jpeg|png|webp|gif)(?:$)/i);
    if (ext) return ext[0].toLowerCase();
  } catch {}

  return item.type === "image" ? ".jpg" : ".mp4";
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
      `পেজ: ${response.pageName}\nমোট মিডিয়া: ${mediaItems.length}টি`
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

  try {
    const tab = await getFacebookTab();

    const response = await chrome.tabs.sendMessage(tab.id, {
      action: "SCAN_MEDIA"
    });

    const pageName = safeName(response.pageName);
    const key = `session_${pageName}`;

    const stored = await chrome.storage.local.get(key);
    const sessionNumber = (stored[key] || 0) + 1;

    await chrome.storage.local.set({
      [key]: sessionNumber
    });

    const folder = `${pageName} (${sessionNumber})`;
    const captions = [];
    const usedNames = new Set();

    let completed = 0;
    let failed = 0;

    for (const item of mediaItems) {
      if (cancelled) break;

      const title = safeName(item.title);
      const caption = String(item.caption || "").trim();

      captions.push(
        `Title: ${title}\nCaption:\n${caption}\n---END---`
      );

      let filename = `${title}${getExtension(item)}`;
      let base = filename.replace(/\.[^.]+$/, "");
      const ext = getExtension(item);
      let count = 2;

      while (usedNames.has(filename.toLowerCase())) {
        filename = `${base} (${count})${ext}`;
        count++;
      }

      usedNames.add(filename.toLowerCase());

      try {
        await new Promise((resolve, reject) => {
          chrome.downloads.download({
            url: item.url,
            filename: `${folder}/${filename}`,
            conflictAction: "uniquify"
          }, downloadId => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(downloadId);
            }
          });
        });

        completed++;
      } catch (error) {
        failed++;
        console.error(error);
      }

      showStatus(
        `ফোল্ডার: ${folder}\nডাউনলোড শুরু: ${completed}\nব্যর্থ: ${failed}\nমোট: ${mediaItems.length}`
      );
    }

    const txt = captions.join("\n\n");
    const dataUrl = "data:text/plain;charset=utf-8," + encodeURIComponent(txt);

    await new Promise((resolve, reject) => {
      chrome.downloads.download({
        url: dataUrl,
        filename: `${folder}/Captions.txt`,
        conflictAction: "uniquify"
      }, id => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve(id);
        }
      });
    });

    showStatus(
      `সেশন: ${folder}\nমিডিয়া: ${completed}\nব্যর্থ: ${failed}\nCaptions.txt তৈরি হয়েছে।`
    );

  } catch (error) {
    showStatus(error.message);
  }
});

cancelBtn.addEventListener("click", () => {
  cancelled = true;
  showStatus("পরবর্তী ডাউনলোডগুলো বন্ধ করা হবে।");
});
