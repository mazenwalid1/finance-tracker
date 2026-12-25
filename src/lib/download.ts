import { Capacitor } from "@capacitor/core";
import { Directory, Encoding, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

/**
 * Saves a file: a download in browsers, the share sheet on Android (which
 * offers Drive, Files and other apps). False when the person cancels.
 */
export async function downloadFile(
  name: string,
  content: string,
  type: string,
): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({
      path: name,
      data: content,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
    });
    try {
      await Share.share({ files: [uri] });
      return true;
    } catch (error) {
      if (error instanceof Error && /cancel/i.test(error.message)) return false;
      throw error;
    }
  }

  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 1000);
  return true;
}
