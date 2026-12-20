/** Request envelopes include metadata around the 64 KiB drawing. */
export const JSON_LIMIT = 16 * 1024;
export const DRAWING_LIMIT = 128 * 1024;
export const FORM_LIMIT = 4096;

export function exceedsLimit(headers: Headers, limit: number): boolean {
  const size = headers.get("content-length");
  return size !== null && (!/^\d+$/.test(size) || Number(size) > limit);
}

/** Count bytes before decoding or parsing, including requests without Content-Length. */
export async function readBoundedText(request: Request, mediaType: string, limit: number): Promise<string | null> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== mediaType ||
    exceedsLimit(request.headers, limit) ||
    !request.body
  )
    return null;

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let remaining = limit;
  let text = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      remaining -= value.byteLength;
      if (remaining < 0) {
        void reader.cancel().catch(() => {});
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function readFormValue(request: Request, key: string): Promise<string | null> {
  const text = await readBoundedText(request, "application/x-www-form-urlencoded", FORM_LIMIT);
  if (!text) return null;
  const values = new URLSearchParams(text).getAll(key);
  return values.length === 1 ? values[0] : null;
}
