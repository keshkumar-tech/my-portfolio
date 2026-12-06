import React, { useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "../theme";
import { useToast } from "../context/ToastProvider";
import { downloadFile, fileNameFromUrl } from "../utils/download";

interface Props {
  visible: boolean;
  resumeUrl: string | null | undefined;
  resumeTitle?: string;
  onClose: () => void;
}

/**
 * Professional confirmation popup before downloading a Resume PDF on mobile.
 * Shows document metadata (title, filename, PDF badge) and waits for
 * explicit confirmation before fetching & opening the save/share dialog.
 */
export function ResumeDownloadModal({
  visible,
  resumeUrl,
  resumeTitle = "Kesh Kumar — Full Stack Developer Resume",
  onClose,
}: Props) {
  const { colors, radius, spacing, typography, shadows, accentAt } = useTheme();
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);

  const accent = accentAt(0);
  const tint = accent.base ?? colors.accent;
  const fileName = resumeUrl
    ? fileNameFromUrl(resumeUrl, "Kesh_Kumar_Full_Stack_Developer.pdf")
    : "Kesh_Kumar_Full_Stack_Developer.pdf";

  const handleConfirm = async () => {
    if (!resumeUrl || downloading) return;
    setDownloading(true);
    try {
      const result = await downloadFile(resumeUrl, {
        fallbackName: fileName,
        dialogTitle: resumeTitle,
      });
      if (result) {
        toast.success(`Resume ready: ${result.name}`);
        onClose();
      } else {
        toast.error("Could not download the resume PDF. Please try again.");
      }
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!downloading) onClose();
      }}
      statusBarTranslucent
    >
      <View style={[styles.root, { backgroundColor: colors.overlay }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (!downloading) onClose();
          }}
        />

        <View
          style={[
            styles.box,
            {
              backgroundColor: colors.card,
              borderColor: tint,
              borderWidth: 1.5,
              borderRadius: radius.xxl,
              padding: spacing.xxl,
              ...shadows.lg,
            },
          ]}
        >
          {/* Accent top rail */}
          <View
            pointerEvents="none"
            style={[
              styles.rail,
              {
                backgroundColor: tint,
                borderTopLeftRadius: radius.xxl,
                borderTopRightRadius: radius.xxl,
              },
            ]}
          />

          {/* Document icon header */}
          <View
            style={[
              styles.iconCircle,
              {
                backgroundColor: accent.tint ?? colors.infoSoft,
                borderRadius: radius.pill,
              },
            ]}
          >
            <Ionicons name="document-text-outline" size={26} color={tint} />
          </View>

          <Text
            style={[typography.h4, { color: colors.text, textAlign: "center" }]}
          >
            Download Resume?
          </Text>
          <Text
            style={[
              typography.bodySm,
              { color: colors.muted, textAlign: "center", lineHeight: 20 },
            ]}
          >
            Confirm to download the PDF resume to your device.
          </Text>

          {/* Document preview card */}
          <View
            style={[
              styles.fileCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: spacing.md,
              },
            ]}
          >
            <View style={styles.badgeRow}>
              <View
                style={[
                  styles.pdfBadge,
                  {
                    backgroundColor: accent.tint ?? colors.infoSoft,
                    borderRadius: radius.pill,
                  },
                ]}
              >
                <Text style={[typography.monoXs, { color: tint }]}>
                  PDF DOCUMENT
                </Text>
              </View>
              <View style={styles.verifiedRow}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={13}
                  color={colors.success}
                />
                <Text style={[typography.monoXs, { color: colors.success }]}>
                  Verified
                </Text>
              </View>
            </View>

            <Text
              style={[
                typography.bodyStrong,
                { color: colors.text, marginTop: 6 },
              ]}
              numberOfLines={2}
            >
              {resumeTitle}
            </Text>
            <Text
              style={[typography.monoXs, { color: colors.muted, marginTop: 2 }]}
              numberOfLines={1}
            >
              {fileName}
            </Text>
          </View>

          {/* Actions */}
          <View
            style={[styles.actions, { gap: spacing.md, marginTop: spacing.xs }]}
          >
            <Pressable
              onPress={onClose}
              disabled={downloading}
              style={({ pressed }) => [
                styles.btn,
                {
                  borderColor: colors.borderStrong,
                  borderRadius: radius.pill,
                  opacity: downloading ? 0.5 : pressed ? 0.8 : 1,
                  backgroundColor: pressed
                    ? (accent.tint ?? colors.surface)
                    : "transparent",
                },
              ]}
            >
              <Text style={[typography.bodyStrong, { color: colors.text }]}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              onPress={handleConfirm}
              disabled={downloading || !resumeUrl}
              style={({ pressed }) => [
                styles.btn,
                {
                  backgroundColor: tint,
                  borderColor: tint,
                  borderRadius: radius.pill,
                  opacity: downloading ? 0.7 : pressed ? 0.85 : 1,
                  ...(pressed ? null : shadows.sm),
                },
              ]}
            >
              {downloading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <View style={styles.btnInner}>
                  <Ionicons
                    name="download-outline"
                    size={16}
                    color={colors.white}
                  />
                  <Text style={[typography.bodyStrong, { color: colors.white }]}>
                    Download PDF
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  box: {
    width: "100%",
    maxWidth: 380,
    alignItems: "center",
    gap: 12,
    overflow: "hidden",
  },
  rail: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  iconCircle: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  fileCard: {
    alignSelf: "stretch",
    borderWidth: StyleSheet.hairlineWidth,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pdfBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  verifiedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actions: {
    flexDirection: "row",
    alignSelf: "stretch",
  },
  btn: {
    flex: 1,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
  },
  btnInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
});
