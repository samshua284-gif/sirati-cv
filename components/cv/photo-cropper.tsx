import { useRef, useState } from "react";
import { Dimensions, Image, Modal, PanResponder, Pressable, StyleSheet, Text, View } from "react-native";

import {
  clampOffsets,
  clampZoom,
  coverScale,
  cropRect,
  initialOffsets,
  zoomAroundCenter,
  type CropRect,
  type Offset,
} from "@/lib/photo-crop-math";

export type PhotoSource = { uri: string; width: number; height: number };

type PhotoCropperProps = {
  source: PhotoSource;
  onCancel: () => void;
  onDone: (rect: CropRect) => void;
};

/**
 * In-app photo editor for the personal photo: drag with one finger, pinch
 * (or use + / −) to zoom, and the circle shows exactly what the CV will
 * show. Nothing is saved until the user taps «تم».
 */
export function PhotoCropper({ source, onCancel, onDone }: PhotoCropperProps) {
  const frame = Math.min(Dimensions.get("window").width - 48, 340);
  const { width: imgW, height: imgH } = source;

  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Offset>(() => initialOffsets(imgW, imgH, frame));
  const zoomRef = useRef(zoom);
  const offsetRef = useRef(offset);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const pinchRef = useRef<number | null>(null);

  const scale = coverScale(imgW, imgH, frame) * zoom;

  const applyOffset = (raw: Offset) => {
    const s = coverScale(imgW, imgH, frame) * zoomRef.current;
    const next = clampOffsets(imgW, imgH, frame, s, raw.x, raw.y);
    offsetRef.current = next;
    setOffset(next);
  };

  const applyZoom = (rawZoom: number) => {
    const next = zoomAroundCenter(imgW, imgH, frame, zoomRef.current, offsetRef.current, rawZoom);
    zoomRef.current = clampZoom(rawZoom);
    offsetRef.current = next;
    setZoom(zoomRef.current);
    setOffset(next);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        lastPosRef.current = null;
        pinchRef.current = null;
      },
      onPanResponderMove: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length === 2) {
          const dist = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
          if (pinchRef.current != null && pinchRef.current > 0) {
            applyZoom(zoomRef.current * (dist / pinchRef.current));
          }
          pinchRef.current = dist;
          lastPosRef.current = null;
        } else if (touches.length === 1) {
          pinchRef.current = null;
          const pos = { x: touches[0].pageX, y: touches[0].pageY };
          if (lastPosRef.current) {
            applyOffset({
              x: offsetRef.current.x + (pos.x - lastPosRef.current.x),
              y: offsetRef.current.y + (pos.y - lastPosRef.current.y),
            });
          }
          lastPosRef.current = pos;
        }
      },
      onPanResponderRelease: () => {
        lastPosRef.current = null;
        pinchRef.current = null;
      },
      onPanResponderTerminate: () => {
        lastPosRef.current = null;
        pinchRef.current = null;
      },
    }),
  ).current;

  return (
    <Modal visible animationType="fade" onRequestClose={onCancel}>
      <View style={styles.root}>
        <Text style={styles.title}>تعديل الصورة الشخصية</Text>
        <Text style={styles.hint}>اسحب الصورة بإصبعك وكبّرها بإصبعين أو بالزرّين، حتى يظهر رأسك كاملًا داخل الدائرة — ثم اضغط «تم».</Text>

        <View style={styles.frameWrap}>
          <View style={[styles.frame, { width: frame, height: frame, borderRadius: frame / 2 }]} {...panResponder.panHandlers}>
            <Image
              source={{ uri: source.uri }}
              resizeMode="stretch"
              style={{
                width: imgW * scale,
                height: imgH * scale,
                transform: [{ translateX: offset.x }, { translateY: offset.y }],
              }}
            />
          </View>
          <View pointerEvents="none" style={[styles.ring, { width: frame, height: frame, borderRadius: frame / 2 }]} />
        </View>

        <View style={styles.zoomRow}>
          <Pressable style={styles.zoomBtn} onPress={() => applyZoom(zoomRef.current / 1.3)}>
            <Text style={styles.zoomBtnText}>−</Text>
          </Pressable>
          <Pressable style={styles.zoomBtn} onPress={() => applyZoom(zoomRef.current * 1.3)}>
            <Text style={styles.zoomBtnText}>+</Text>
          </Pressable>
        </View>

        <Pressable style={styles.doneBtn} onPress={() => onDone(cropRect(imgW, imgH, frame, scale, offset.x, offset.y))}>
          <Text style={styles.doneText}>تم</Text>
        </Pressable>
        <Pressable style={styles.cancelBtn} onPress={onCancel}>
          <Text style={styles.cancelText}>إلغاء</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#171310",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    gap: 16,
  },
  title: { color: "#F5EFE6", fontSize: 20, fontWeight: "800", textAlign: "center" },
  hint: { color: "#CBBFAE", fontSize: 13, lineHeight: 20, textAlign: "center" },
  frameWrap: { alignItems: "center", justifyContent: "center" },
  frame: { overflow: "hidden", backgroundColor: "#000" },
  ring: { position: "absolute", borderWidth: 2, borderColor: "#F5EFE6" },
  zoomRow: { flexDirection: "row", gap: 16 },
  zoomBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1.5,
    borderColor: "#CBBFAE",
    alignItems: "center",
    justifyContent: "center",
  },
  zoomBtnText: { color: "#F5EFE6", fontSize: 26, fontWeight: "700" },
  doneBtn: {
    backgroundColor: "#A4443A",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 64,
    marginTop: 8,
  },
  doneText: { color: "#FFF", fontSize: 18, fontWeight: "800" },
  cancelBtn: { paddingVertical: 8, paddingHorizontal: 24 },
  cancelText: { color: "#CBBFAE", fontSize: 15, fontWeight: "600" },
});
