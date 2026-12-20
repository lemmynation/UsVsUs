import { describe, expect, it } from "vitest";
import { exceedsLimit, FORM_LIMIT, readBoundedText, readFormValue } from "@/lib/request-body";

const json = "application/json";
function request(body: BodyInit, type = json, length?: number) {
  return new Request("https://example.org", {
    method: "POST",
    body,
    duplex: "half",
    headers: { "Content-Type": type, ...(length === undefined ? {} : { "Content-Length": String(length) }) },
  } as RequestInit);
}
function streamed(text: string) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes.slice(0, 1));
      controller.enqueue(bytes.slice(1));
      controller.close();
    },
  });
}

describe("bounded input", () => {
  it("checks actual bytes across chunks even without a length or with a small declaration", async () => {
    expect(await readBoundedText(request(streamed("🍋")), json, 4)).toBe("🍋");
    expect(await readBoundedText(request(streamed("🍋")), json, 3)).toBeNull();
    expect(await readBoundedText(request(streamed("🍋"), json, 1), json, 3)).toBeNull();
  });
  it("rejects excessive declarations without consuming the stream", async () => {
    const input = request("{}", json, 99);
    expect(await readBoundedText(input, json, 20)).toBeNull();
    expect(input.bodyUsed).toBe(false);
    expect(exceedsLimit(new Headers({ "content-length": "invalid" }), 20)).toBe(true);
  });
  it("requires the expected media type and valid UTF-8", async () => {
    expect(await readBoundedText(request("{}", "text/plain"), json, 2)).toBeNull();
    expect(await readBoundedText(request(new Uint8Array([255])), json, 2)).toBeNull();
    expect(await readBoundedText(request("{}", json + "; charset=utf-8"), json, 2)).toBe("{}");
  });
  it("limits form data and requires a single field value", async () => {
    const form = (data: string) => readFormValue(request(data, "application/x-www-form-urlencoded"), "a");
    expect(await form("a=A%26B")).toBe("A&B");
    expect(await form("a=1&a=2")).toBeNull();
    expect(await form("a=" + "a".repeat(FORM_LIMIT))).toBeNull();
  });
});
