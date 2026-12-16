import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabaseEnv, readSupabaseEnv } from "@/lib/supabase/env";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("окружение Supabase", () => {
  it("читает URL и publishable key из process.env", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://demo.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_demo");

    expect(getSupabaseEnv()).toEqual({
      url: "https://demo.supabase.co",
      publishableKey: "sb_publishable_demo",
    });
    expect(readSupabaseEnv()).toEqual({
      url: "https://demo.supabase.co",
      publishableKey: "sb_publishable_demo",
    });
  });

  it("падает с понятным сообщением, если переменные не заданы", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    expect(readSupabaseEnv()).toBeNull();
    expect(() => getSupabaseEnv()).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });
});
