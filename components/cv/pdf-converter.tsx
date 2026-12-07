import { useRef } from "react";
import { View } from "react-native";
import { WebView } from "react-native-webview";

import { buildPdfConverterHtml } from "@/lib/pdfjs-html";

type PdfConverterProps = {
  pdfBase64: string;
  onDone: (images: string[]) => void;
  onError: (message: string) => void;
};

/**
 * Hidden converter: renders the given PDF's pages to JPEG images on-device
 * (pdf.js inside a WebView) and reports back one data URL per page.
 * Mount it only while a conversion is pending; unmount when it settles.
 */
export function PdfConverter({ pdfBase64, onDone, onError }: PdfConverterProps) {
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
        source={{ html: buildPdfConverterHtml(pdfBase64) }}
        onMessage={(event) => {
          try {
            const data = JSON.parse(event.nativeEvent.data) as {
              type?: string;
              images?: unknown;
              message?: unknown;
            };
            if (data.type === "done") {
              const images = Array.isArray(data.images)
                ? data.images.filter((item): item is string => typeof item === "string")
                : [];
              settle(() => onDone(images));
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
