import React, { useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { useTheme } from "../../theme";

/** A file chosen on the device, ready to be appended to FormData. */
export interface PickedFile {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
}

/**
 * Builds the exact multipart payload the DRF serializers expect:
 * a `file`/`image` field carrying the binary plus the other model fields.
 */
export function buildFormData(
  fields: Record<string, string | number | boolean | null | undefined>,
  file?: { field: string; file: PickedFile } | null,
): FormData {
  const form = new FormData();

  Object.entries(fields).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    form.append(
      key,
      typeof value === "boolean" ? (value ? "true" : "false") : String(value),
    );
  });

  if (file) {
    form.append(file.field, {
      uri: file.file.uri,
      name: file.file.name,
      type: file.file.mimeType,
    } as unknown as Blob);
  }

  return form;
}

/** Opens the gallery and returns the chosen image (or null if cancelled). */
export async function pickImageFromLibrary(): Promise<PickedFile | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      "Permission needed",
      "Please allow access to your photos so you can upload images.",
    );
    return null;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    quality: 0.85,
    allowsEditing: false,
  });
  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    name: asset.fileName || `image_${Date.now()}.jpg`,
    mimeType: asset.mimeType || "image/jpeg",
    size: asset.fileSize,
  };
}

/** Opens the camera and returns the captured photo (or null). */
export async function captureImage(): Promise<PickedFile | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    Alert.alert(
      "Permission needed",
      "Please allow camera access to take a photo.",
    );
    return null;
  }

  const result = await ImagePicker.launchCameraAsync({ quality: 0.85 });
  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];
  return {
    uri: asset.uri,
    name: asset.fileName || `photo_${Date.now()}.jpg`,
    mimeType: asset.mimeType || "image/jpeg",
    size: asset.fileSize,
  };
}

/** Opens the Android document picker (PDFs, ZIPs, spreadsheets, any type). */
export async function pickDocument(
  opts: { type?: string[]; multiple?: boolean } = {},
): Promise<PickedFile[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: opts.type ?? ["*/*"],
    multiple: opts.multiple ?? false,
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.length) return [];

  return result.assets.map((a) => ({
    uri: a.uri,
    name: a.name,
    mimeType: a.mimeType || "application/octet-stream",
    size: a.size,
  }));
}

/* ------------------------------------------------------------------ */
/* Upload UI                                                           */
/* ------------------------------------------------------------------ */

interface FilePickerFieldProps {
  label: string;
  /** Currently attached file (for previews). */
  file: PickedFile | null;
  onChange: (file: PickedFile | null) => void;
  /** `image` opens gallery+camera; `document` opens the file browser. */
  mode?: "image" | "document";
  hint?: string;
  required?: boolean;
  /** Show an existing server-side file when editing. */
  existingUrl?: string | null;
  error?: string | null;
  /** Restrict the document picker (defaults to any file type). */
  docTypes?: string[];
}

/**
 * Upload control matching the web app's `<input type="file">` fields.
 *
 * Images offer gallery + camera (the mobile equivalents of a file input that
 * accepts images); documents use the Android file browser. Either way the
 * bytes are posted to the same backend upload contract.
 */
export function FilePickerField({
  label,
  file,
  onChange,
  mode = "image",
  hint,
  required,
  existingUrl,
  error,
  docTypes,
}: FilePickerFieldProps) {
  const { colors, radius, spacing, typography } = useTheme();
  const [busy, setBusy] = useState(false);

  const choose = () => {
    if (mode === "image") {
      Alert.alert(label, "Choose a source", [
        {
          text: "Gallery",
          onPress: async () => {
            setBusy(true);
            try {
              const picked = await pickImageFromLibrary();
              if (picked) onChange(picked);
            } finally {
              setBusy(false);
            }
          },
        },
        {
          text: "Camera",
          onPress: async () => {
            setBusy(true);
            try {
              const shot = await captureImage();
              if (shot) onChange(shot);
            } finally {
              setBusy(false);
            }
          },
        },
        { text: "Cancel", style: "cancel" },
      ]);
      return;
    }

    (async () => {
      setBusy(true);
      try {
        const picked = await pickDocument({ type: docTypes });
        if (picked.length) onChange(picked[0]);
      } finally {
        setBusy(false);
      }
    })();
  };

  const previewUri = file?.uri ?? existingUrl ?? null;

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.label, { color: colors.muted }]}>
        {label}
        {required ? <Text style={{ color: colors.danger }}> *</Text> : null}
      </Text>

      <Pressable
        onPress={choose}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={`Choose ${label}`}
        style={({ pressed }) => [
          styles.picker,
          {
            backgroundColor: colors.inputBg,
            borderColor: error ? colors.danger : colors.border,
            borderRadius: radius.lg,
            padding: spacing.md,
            opacity: pressed || busy ? 0.85 : 1,
          },
        ]}
      >
        {previewUri && mode === "image" ? (
          <Image
            source={{ uri: previewUri }}
            style={[
              styles.thumb,
              { borderRadius: radius.md, backgroundColor: colors.surface },
            ]}
            resizeMode="cover"
          />
        ) : (
          <View
            style={[
              styles.thumb,
              styles.thumbCenter,
              { borderRadius: radius.md, backgroundColor: colors.surface },
            ]}
          >
            <Ionicons
              name={mode === "image" ? "image-outline" : "document-outline"}
              size={24}
              color={colors.accent}
            />
          </View>
        )}

        <View style={{ flex: 1 }}>
          <Text
            style={[typography.bodySm, { color: colors.text }]}
            numberOfLines={1}
          >
            {file
              ? file.name
              : existingUrl
                ? "Current file — tap to replace"
                : "Tap to choose a file"}
          </Text>
          {hint ? (
            <Text
              style={[typography.caption, { color: colors.muted }]}
              numberOfLines={2}
            >
              {hint}
            </Text>
          ) : null}
        </View>

        {file ? (
          <Pressable
            onPress={() => onChange(null)}
            hitSlop={10}
            accessibilityLabel="Remove file"
          >
            <Ionicons name="close-circle" size={22} color={colors.danger} />
          </Pressable>
        ) : (
          <Ionicons
            name="cloud-upload-outline"
            size={20}
            color={colors.muted}
          />
        )}
      </Pressable>

      {error ? (
        <Text style={[typography.caption, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  picker: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  thumb: { width: 52, height: 52 },
  thumbCenter: { alignItems: "center", justifyContent: "center" },
});
