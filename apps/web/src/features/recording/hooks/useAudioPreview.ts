import { useEffect, useState } from "react";

interface Preview {
  blob: Blob;
  url: string;
}

export function useAudioPreview(blob: Blob | null): string | null {
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setPreview({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  return preview && preview.blob === blob ? preview.url : null;
}