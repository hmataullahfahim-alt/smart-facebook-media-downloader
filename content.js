
(() => {
  if (window.smartFacebookDownloaderLoaded) return;
  window.smartFacebookDownloaderLoaded = true;

  function getPageName() {
    return (document.title || "Facebook")
      .replace(/\s*\|\s*Facebook.*$/i, "")
      .trim();
  }

  function getPostInfo(element) {
    const post = element.closest('[role="article"]');

    if (!post) {
      return {
        title: element.getAttribute("aria-label") || "",
        caption: ""
      };
    }

    const caption = post.innerText || "";
    const lines = caption
      .split("\n")
      .map(line => line.trim())
      .filter(Boolean);

    return {
      title: lines[0] || "Facebook Media",
      caption
    };
  }

  function findMedia() {
    const items = [];
    const seen = new Set();

    document.querySelectorAll("video").forEach(video => {
      const url = video.currentSrc || video.src;

      if (!url || seen.has(url)) return;
      seen.add(url);

      const info = getPostInfo(video);

      items.push({
        type: "video",
        url,
        title: info.title || "Facebook Video",
        caption: info.caption
      });
    });

    document.querySelectorAll('img[src*="scontent"]').forEach(img => {
      const url = img.src;

      if (!url || seen.has(url)) return;
      seen.add(url);

      const info = getPostInfo(img);

      items.push({
        type: "image",
        url,
        title: info.title || img.alt || "Facebook Image",
        caption: info.caption
      });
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
