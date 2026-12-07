import { useRef } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";
import { Paths } from "expo-file-system";

import { buildPdfConverterHtml } from "@/lib/pdfjs-html";

type PdfConverterProps = {
  /** file:// URI of the persisted PDF copy; the page fetches it directly. */
  pdfUri: string;
  /** Fires once per converted page, in order, as soon as the page is ready. */
  onPage: (image: string, index: number, total: number) => void;
  /** Conversion finished; totalPages is the PDF's real page count (may exceed the converted count when the cap cut it short). */
  onDone: (totalPages: number) => void;
  onError: (message: string) => void;
};

/**
 * Hidden converter: renders the given PDF's pages to JPEG images on-device
 * (pdf.js inside a WebView) and streams each page back as it finishes.
 * Mount it only while a conversion is pending; unmount when it settles.
 */
export function PdfConverter({ pdfUri, onPage, onDone, onError }: PdfConverterProps) {
  const settled = useRef(false);
  const settle = (action: () => void) => {
    if (settled.current) return;
    settled.current = true;
    action();
  };

  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, bottom: 0, width: 2, height: 2, opacity: 0.02 }}>
      <WebView
        originWhitelist={["*"]}
        allowFileAccess
        allowFileAccessFromFileURLs
        allowUniversalAccessFromFileURLs
        source={{ html: buildPdfConverterHtml(pdfUri), baseUrl: Paths.document.uri }}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data) as {
              type?: string;
              image?: unknown;
              index?: unknown;
              total?: unknown;
              message?: unknown;
            };
            if (data.type === "page" && typeof data.image === "string") {
              onPage(data.image, Number(data.index ?? 0), Number(data.total ?? 0));
            } else if (data.type === "done") {
              settle(() => onDone(Number((data as { totalPages?: unknown }).totalPages ?? 0)));
            } else if (data.type === "error") {
              settle(() => onError(String(data.message ?? "unknown error")));
            }
          } catch {
            // Not a converter message — ignore.
          }
        }}
        onError={() => settle(() => onError("webview error"))}
      />
    </View>
  );
}
