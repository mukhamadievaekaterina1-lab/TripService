import { expect, test } from "vitest";
import { readLlmState, readPayState, readState } from "@/lib/screen-state";

test("состояние экрана читается из параметра адреса", () => {
  expect(readState("loading")).toBe("loading");
  expect(readState("empty")).toBe("empty");
  expect(readState("error")).toBe("error");
  expect(readState("success")).toBe("success");
});

test("без параметра и с неизвестным значением экран показывает успех", () => {
  expect(readState(undefined)).toBe("success");
  expect(readState("")).toBe("success");
  expect(readState("wat")).toBe("success");
  expect(readState(["empty", "error"])).toBe("empty");
});

test("у формы оплаты адрес без параметра — сама форма, а не успех", () => {
  expect(readPayState(undefined)).toBe("form");
  expect(readPayState("loading")).toBe("loading");
  expect(readPayState("error")).toBe("error");
  expect(readPayState("success")).toBe("success");
  expect(readPayState("empty")).toBe("form");
});

test("состояния помощника читаются из ?llm=, без параметра — обычная панель", () => {
  expect(readLlmState("loading")).toBe("loading");
  expect(readLlmState("error")).toBe("error");
  expect(readLlmState("timeout")).toBe("timeout");
  expect(readLlmState(["error", "timeout"])).toBe("error");
  expect(readLlmState(undefined)).toBeNull();
  expect(readLlmState("")).toBeNull();
  expect(readLlmState("success")).toBeNull();
});
