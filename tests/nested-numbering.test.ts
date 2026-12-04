import { describe, expect, test } from "bun:test";
import { nextToggleNumber, renumberToggles } from "../src/editor-blocks";

describe("nested toggle numbering", () => {
  test("renumbers root and nested callouts in source order", () => {
    const source = [
      "> [!question]- **9. Outer**",
      "> answer",
      "> > [!question]- **7. Nested one**",
      "> > answer",
      "> > > [!question]- **4. Nested two**",
      "> > > answer",
      "> [!question]- **3. Next root**",
    ].join("\n");

    expect(renumberToggles(source)).toBe([
      "> [!question]- **1. Outer**",
      "> answer",
      "> > [!question]- **2. Nested one**",
      "> > answer",
      "> > > [!question]- **3. Nested two**",
      "> > > answer",
      "> [!question]- **4. Next root**",
    ].join("\n"));
  });

  test("next number follows the last nested question, not viewport depth", () => {
    expect(nextToggleNumber([
      "> [!question]- **1. Outer**",
      "> > [!question]- **2. Nested**",
      "> > > [!question]- **6. Deepest**",
    ])).toBe(7);
  });

  test("numbered HTML summaries remain supported", () => {
    expect(nextToggleNumber(["<summary><b>4. Summary question</b></summary>"])).toBe(5);
  });

  test("fenced examples are ignored at root and nested blockquote levels", () => {
    const source = [
      "> [!question]- **9. Real outer**",
      "> ```markdown",
      "> > [!question]- **80. Nested example**",
      "> ```",
      "> > [!question]- **4. Real nested**",
      "```markdown",
      "> [!question]- **70. Root example**",
      "```",
      "> [!question]- **5. Real next**",
    ].join("\n");

    expect(renumberToggles(source)).toBe([
      "> [!question]- **1. Real outer**",
      "> ```markdown",
      "> > [!question]- **80. Nested example**",
      "> ```",
      "> > [!question]- **2. Real nested**",
      "```markdown",
      "> [!question]- **70. Root example**",
      "```",
      "> [!question]- **3. Real next**",
    ].join("\n"));
    expect(nextToggleNumber(source.split("\n"))).toBe(6);
  });

  test("HTML details summaries are numbered at every depth", () => {
    const source = [
      "<details>",
      "<summary><b>8. Outer</b></summary>",
      "<details>",
      "<summary><b>5. Inner</b></summary>",
      "</details>",
      "</details>",
    ].join("\n");

    expect(renumberToggles(source)).toBe([
      "<details>",
      "<summary><b>1. Outer</b></summary>",
      "<details>",
      "<summary><b>2. Inner</b></summary>",
      "</details>",
      "</details>",
    ].join("\n"));
  });
});
