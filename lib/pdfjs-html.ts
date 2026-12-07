import { PDF_LIB_SOURCE } from "./pdfjs/pdf-lib";
import { PDF_WORKER_SOURCE } from "./pdfjs/pdf-worker";

// Builds the self-contained converter page that runs inside a hidden WebView.
// pdf.js is bundled with the app, so conversion happens fully on the device.
// The PDF itself is NOT passed through this page's markup: the page reads
// it straight from the app's files (a file:// URI via XMLHttpRequest —
// fetch() refuses file:// URLs from a WebView page, XHR with a file://
// base URL is the route that works), so a large PDF never balloons into
// a giant base64 string crossing the bridge several times over — that
// transport was what stalled big files before the first page.
// One JPEG per page streams out through ReactNativeWebView.postMessage as
// each page finishes, and each page's white margins are trimmed away.

const MAX_PAGES = 30;
const TARGET_WIDTH = 1000;

const libSource = PDF_LIB_SOURCE.replace(/<\/script/gi, "<\\/script");
const workerLiteral = JSON.stringify(PDF_WORKER_SOURCE).replace(/<\/script/gi, "<\\/script");

export function buildPdfConverterHtml(pdfUri: string): string {
  return `<!doctype html>
<html><head><meta charset="utf-8" /></head><body>
<script>${libSource}</script>
<script>
(function () {
  function send(obj) {
    window.ReactNativeWebView.postMessage(JSON.stringify(obj));
  }
  function trimWhiteMargins(src) {
    try {
      var w = src.width, h = src.height;
      var ctx = src.getContext("2d");
      var data = ctx.getImageData(0, 0, w, h).data;
      var step = 2;
      var minX = w, minY = h, maxX = -1, maxY = -1;
      for (var y = 0; y < h; y += step) {
        for (var x = 0; x < w; x += step) {
          var i = (y * w + x) * 4;
          if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) return src;
      var pad = 14;
      minX = Math.max(0, minX - pad);
      minY = Math.max(0, minY - pad);
      maxX = Math.min(w - 1, maxX + pad);
      maxY = Math.min(h - 1, maxY + pad);
      var cw = maxX - minX + 1, ch = maxY - minY + 1;
      if (cw >= w * 0.98 && ch >= h * 0.98) return src;
      var out = document.createElement("canvas");
      out.width = cw;
      out.height = ch;
      var octx = out.getContext("2d");
      octx.fillStyle = "#ffffff";
      octx.fillRect(0, 0, cw, ch);
      octx.drawImage(src, minX, minY, cw, ch, 0, 0, cw, ch);
      return out;
    } catch (e) {
      return src;
    }
  }
  function loadPdfBytes(url) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", url, true);
      xhr.responseType = "arraybuffer";
      xhr.onload = function () {
        // A successful file:// read in a WebView reports status 0.
        if (xhr.response && (xhr.status === 0 || (xhr.status >= 200 && xhr.status < 300))) {
          resolve(xhr.response);
        } else {
          reject(new Error("could not read the PDF file (status " + xhr.status + ")"));
        }
      };
      xhr.onerror = function () {
        reject(new Error("could not read the PDF file"));
      };
      xhr.send();
    });
  }
  try {
    var workerBlob = new Blob([${workerLiteral}], { type: "text/javascript" });
    pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(workerBlob);
    loadPdfBytes(${JSON.stringify(pdfUri)})
      .then(function (buffer) {
        return pdfjsLib.getDocument({ data: new Uint8Array(buffer) }).promise;
      })
      .then(function (pdf) {
        var total = Math.min(pdf.numPages, ${MAX_PAGES});
        var chain = Promise.resolve();
        function renderPage(n) {
          return pdf.getPage(n).then(function (page) {
            var base = page.getViewport({ scale: 1 });
            var viewport = page.getViewport({ scale: ${TARGET_WIDTH} / base.width });
            var canvas = document.createElement("canvas");
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            var ctx = canvas.getContext("2d");
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
              var trimmed = trimWhiteMargins(canvas);
              send({ type: "page", index: n, total: total, totalPages: pdf.numPages, image: trimmed.toDataURL("image/jpeg", 0.8) });
            });
          });
        }
        for (var n = 1; n <= total; n++) {
          (function (pageNumber) {
            chain = chain.then(function () {
              return renderPage(pageNumber);
            });
          })(n);
        }
        chain.then(
          function () {
            send({ type: "done", totalPages: pdf.numPages });
          },
          function (err) {
            send({ type: "error", message: String((err && err.message) || err) });
          }
        );
      })
      .catch(function (err) {
        send({ type: "error", message: String((err && err.message) || err) });
      });
  } catch (err) {
    send({ type: "error", message: String((err && err.message) || err) });
  }
})();
</script>
</body></html>`;
}
