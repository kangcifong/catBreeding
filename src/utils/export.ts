import { Platform, Share } from 'react-native';

export async function exportTextFile(
  filename: string,
  content: string,
  mimeType = 'text/plain;charset=utf-8'
): Promise<{ ok: boolean; message: string }> {
  if (Platform.OS === 'web') {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return { ok: true, message: `已下載 ${filename}` };
    } catch (err) {
      return { ok: false, message: `瀏覽器匯出失敗：${String(err)}` };
    }
  }

  try {
    const fs = await import('expo-file-system');
    const Sharing = await import('expo-sharing');
    const targetFile = new fs.File(fs.Paths.cache, filename);
    targetFile.create({ overwrite: true });
    targetFile.write(content);

    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(targetFile.uri, {
        mimeType: mimeType.split(';')[0],
        dialogTitle: `匯出 ${filename}`,
      });
      return { ok: true, message: `已產生並開啟分享 ${filename}` };
    }
  } catch (err) {
    console.warn('FileSystem/Sharing fallback triggered:', err);
  }

  try {
    await Share.share({
      title: filename,
      message: content,
    });
    return { ok: true, message: `已透過系統分享文字內容：${filename}` };
  } catch (err) {
    return { ok: false, message: `匯出失敗：${String(err)}` };
  }
}
