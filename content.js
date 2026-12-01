
(() => {
  if (window.smartFacebookDownloaderLoaded) return;
  window.smartFacebookDownloaderLoaded = true;

  function getPageName() {
    const title = document.title || "Facebook";
    return title.replace(/\s*\|\s*Facebook.*$/i, "").trim();
  }

  function findMedia() {
    const items = [];
    const seen = new Set();

    document.querySelectorAll("video").forEach((video) => {
      const url = video.currentSrc || video.src;

      if (url && !seen.has(url)) {
        seen.add(url);
        items.push({
          type: "video",
          url,
          title: video.getAttribute("aria-label") || "Facebook Video",
          caption: ""
        });
      }
    });

    document.querySelectorAll('img[src*="scontent"]').forEach((img) => {
      const url = img.src;

      if (url && !seen.has(url)) {
        seen.add(url);
        items.push({
          type: "image",
          url,
          title: img.alt || "Facebook Image",
          caption: ""
        });
      }
    });

    return items;
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "SCAN_MEDIA") {
      sendResponse({
        success: true,
        pageName: getPageName(),
        items: findMedia()
      });
    }
  });

  console.log("Smart Facebook Downloader ready.");
})();
