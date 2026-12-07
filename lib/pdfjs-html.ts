import { PDF_LIB_SOURCE } from "./pdfjs/pdf-lib";
import { PDF_WORKER_SOURCE } from "./pdfjs/pdf-worker";

// Builds the self-contained converter page that runs inside a hidden WebView.
// pdf.js is bundled with the app, so conversion happens fully on the device:
// the picked PDF (as base64) goes in, one JPEG data URL per page comes out
// through ReactNativeWebView.postMessage. Pages are capped at 10 and rendered
// at 1100px wide — plenty for a printed A4 attachment page.

const MAX_PAGES = 10;
const TARGET_WIDTH = 1100;

const libSource = PDF_LIB_SOURCE.replace(/<\/script/gi, "<\\/script");
const workerLiteral = JSON.stringify(PDF_WORKER_SOURCE).replace(/<\/script/gi, "<\\/script");

export function buildPdfConverterHtml(pdfBase64: string): string {
  return `<!doctype html>
<html><head><meta charset="utf-8" /></head><body>
<script>${libSource}</script>
<script>
(function () {
  function send(obj) {
    window.ReactNativeWebView.postMessage(JSON.stringify(obj));
  }
  try {
    var workerBlob = new Blob([${workerLiteral}], { type: "text/javascript" });
    pdfjsLib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(workerBlob);
    var binary = atob(${JSON.stringify(pdfBase64)});
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    pdfjsLib
      .getDocument({ data: bytes })
      .promise.then(function (pdf) {
        var total = Math.min(pdf.numPages, ${MAX_PAGES});
        var images = [];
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
              images.push(canvas.toDataURL("image/jpeg", 0.82));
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
            send({ type: "done", images: images, totalPages: pdf.numPages });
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
