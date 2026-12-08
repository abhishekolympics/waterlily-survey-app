import { describe, expect, it } from "vitest";
import { validateAnswers, type Question } from "./validation.js";

function question(overrides: Partial<Question> = {}): Question {
  return {
    key: "q",
    type: "text",
    required: true,
    options: null,
    min: null,
    max: null,
    wholeNumber: false,
    noFuture: false,
    ...overrides,
  };
}

/** Validates one answer and returns its value or its error message. */
function check(overrides: Partial<Question>, answer: unknown) {
  const result = validateAnswers([question(overrides)], { q: answer });
  return result.ok
    ? { value: result.values.get("q") }
    : { error: result.errors.q };
}

describe("required", () => {
  const missing = { error: "This question is required" };

  it.each([undefined, null, "", "   ", []])("rejects %j", (answer) => {
    expect(check({}, answer)).toEqual(missing);
  });

  it("rejects a question that is not in the answers at all", () => {
    expect(validateAnswers([question()], {})).toEqual({
      ok: false,
      errors: { q: missing.error },
    });
  });

  it("leaves a blank optional answer out of the values", () => {
    const result = validateAnswers([question({ required: false })], { q: " " });
    expect(result).toEqual({ ok: true, values: new Map() });
  });

  it("accepts zero as an answer", () => {
    expect(check({ type: "number" }, 0)).toEqual({ value: 0 });
  });
});

describe("number min and max", () => {
  const range = { type: "number", min: 0, max: 6 } as const;

  it.each([0, 3, 6])("accepts %d", (answer) => {
    expect(check(range, answer)).toEqual({ value: answer });
  });

  it("rejects a number below the minimum", () => {
    expect(check(range, -1)).toEqual({ error: "Must be at least 0" });
  });

  it("rejects a number above the maximum", () => {
    expect(check(range, 7)).toEqual({ error: "Must be at most 6" });
  });

  it.each(["3", NaN, Infinity])("rejects %s as not a number", (answer) => {
    expect(check(range, answer)).toEqual({ error: "Please enter a number" });
  });
});

describe("whole numbers", () => {
  const field = { type: "number", wholeNumber: true } as const;

  it("accepts a whole number", () => {
    expect(check(field, 2)).toEqual({ value: 2 });
  });

  it("rejects a fraction", () => {
    expect(check(field, 2.5)).toEqual({ error: "Please enter a whole number" });
  });

  it("allows fractions elsewhere", () => {
    expect(check({ type: "number" }, 2.5)).toEqual({ value: 2.5 });
  });

  it("formats a large limit", () => {
    expect(check({ type: "number", max: 10_000_000 }, 10_000_001)).toEqual({
      error: "Must be at most 10,000,000",
    });
  });
});

describe("invalid option", () => {
  const options = ["Yes", "No"];

  it("rejects a single choice that is not offered", () => {
    expect(check({ type: "single_choice", options }, "Maybe")).toEqual({
      error: "Please choose one of the options",
    });
  });

  it("rejects a list for a single choice", () => {
    expect(check({ type: "single_choice", options }, ["Yes"])).toEqual({
      error: "Please choose one of the options",
    });
  });

  it("rejects a multi choice if any item is not offered", () => {
    expect(check({ type: "multi_choice", options }, ["Yes", "Maybe"])).toEqual({
      error: "Please choose from the options",
    });
  });

  it("rejects a plain string for a multi choice", () => {
    expect(check({ type: "multi_choice", options }, "Yes")).toEqual({
      error: "Please choose from the options",
    });
  });
});

describe("multi choice combinations", () => {
  const field: Partial<Question> = {
    type: "multi_choice",
    options: ["Diabetes", "Stroke", "None of these"],
  };

  it("accepts several conditions", () => {
    expect(check(field, ["Diabetes", "Stroke"])).toEqual({
      value: ["Diabetes", "Stroke"],
    });
  });

  it('accepts "None of these" on its own', () => {
    expect(check(field, ["None of these"])).toEqual({
      value: ["None of these"],
    });
  });

  it('rejects "None of these" combined with a condition', () => {
    expect(check(field, ["Diabetes", "None of these"])).toEqual({
      error: '"None of these" cannot be combined with others',
    });
  });

  it("removes duplicates", () => {
    expect(check(field, ["Stroke", "Stroke"])).toEqual({ value: ["Stroke"] });
  });
});

describe("dates", () => {
  const badDate = { error: "Please enter a valid date (YYYY-MM-DD)" };

  it.each(["1950-02-28", "2024-02-29"])("accepts %s", (answer) => {
    expect(check({ type: "date" }, answer)).toEqual({ value: answer });
  });

  it.each([
    "2025-02-29", // not a leap year
    "2025-04-31",
    "2025-13-01",
    "2025-00-10",
    "28-02-1950",
    "1950-2-8",
    "1950-02-28T00:00:00Z",
    "yesterday",
    19500228,
  ])("rejects %j", (answer) => {
    expect(check({ type: "date" }, answer)).toEqual(badDate);
  });
});

describe("future dates", () => {
  const field = { type: "date", noFuture: true } as const;
  const daysFromNow = (days: number) =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

  it("accepts today", () => {
    const today = daysFromNow(0);
    expect(check(field, today)).toEqual({ value: today });
  });

  it("rejects tomorrow", () => {
    expect(check(field, daysFromNow(1))).toEqual({
      error: "Date cannot be in the future",
    });
  });

  it("allows future dates elsewhere", () => {
    expect(check({ type: "date" }, "2999-01-01")).toEqual({
      value: "2999-01-01",
    });
  });
});

describe("trimming", () => {
  it.each(["text", "textarea"] as const)("trims %s answers", (type) => {
    expect(check({ type }, "  Pat Doe \n")).toEqual({ value: "Pat Doe" });
  });

  it("measures the length limit after trimming", () => {
    const longest = "a".repeat(200);
    expect(check({}, `  ${longest}  `)).toEqual({ value: longest });
    expect(check({}, `${longest}a`)).toEqual({
      error: "Please use at most 200 characters",
    });
  });
});
