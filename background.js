
chrome.runtime.onInstalled.addListener(() => {
  console.log("Smart Facebook Media Downloader installed.");
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "GET_STATUS") {
    sendResponse({
      success: true,
      status: "Extension is running"
    });
  }

  if (message.action === "DOWNLOAD_FILE") {
    chrome.downloads.download(
      {
        url: message.url,
        filename: message.filename || "Facebook-Media/download",
        conflictAction: "uniquify"
      },
      (downloadId) => {
        if (chrome.runtime.lastError) {
          sendResponse({
            success: false,
            error: chrome.runtime.lastError.message
          });
        } else {
          sendResponse({
            success: true,
            downloadId
          });
        }
      }
    );

    return true;
  }
});
