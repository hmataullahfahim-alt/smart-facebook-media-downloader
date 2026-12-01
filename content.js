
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
    const caption = post?.innerText || "";
    const lines = caption.split("\n")
      .map(line => line.trim())
      .filter(Boolean);

    return {
      title: lines[0] || element.getAttribute("aria-label") || "Facebook Media",
      caption
    };
  }

  function findMedia() {
    const items = [];
    const seen = new Set();

    // Find actual video sources exposed by the page
    document.querySelectorAll("video").forEach(video => {
      const sources = [
        video.currentSrc,
        video.src,
        video.getAttribute("src"),
        ...Array.from(video.querySelectorAll("source"))
          .map(source => source.src || source.getAttribute("src"))
      ];

      for (const url of sources) {
        if (!url || seen.has(url)) continue;

        // Do not treat thumbnail images or blob URLs as direct downloads
        if (url.startsWith("blob:")) continue;
        if (!/^https?:\/\//i.test(url)) continue;

        seen.add(url);

        const info = getPostInfo(video);

        items.push({
          type: "video",
          url,
          title: info.title || "Facebook Video",
          caption: info.caption
        });

        break;
      }
    });

    // Find images separately; exclude video posters
    document.querySelectorAll("img").forEach(img => {
      if (img.closest("video")) return;

      const url = img.currentSrc || img.src;

      if (!url || seen.has(url)) return;
      if (!/^https?:\/\//i.test(url)) return;
      if (!url.includes("scontent")) return;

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
