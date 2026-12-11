import { describe, expect, test } from "bun:test"
import { SessionSystemPrompt } from "@opencode/core/session/system-prompt"
import PROMPT_GPT from "../src/plugin/system-prompt/gpt.txt"
import PROMPT_GPT_6_2 from "../src/plugin/system-prompt/gpt-6.2.txt"
import PROMPT_ASTRA from "../src/plugin/system-prompt/gpt-astra.txt"

test("renders the default system prompt instructions", () => {
  const prompt = SessionSystemPrompt.make(["edit", "read", "shell"])
  expect(prompt).not.toContain("${OPENCODE_TOOL_GUIDANCE}")
  expect(prompt).toContain("Use the edit tool for targeted changes to existing text files")
})

describe("Code Mode parallel guidance replacement", () => {
  test("replaces only the parallel-tool-calls line when codeModeParallel is true and execute is offered", () => {
    const base = SessionSystemPrompt.make(["execute", "subagent"])
    const replaced = SessionSystemPrompt.make(["execute", "subagent"], { codeModeParallel: true })

    expect(base).toContain(SessionSystemPrompt.PARALLEL_TOOLS_LINE)
    expect(base).not.toContain(SessionSystemPrompt.CODEMODE_PARALLEL_LINE)

    expect(replaced).toContain(SessionSystemPrompt.CODEMODE_PARALLEL_LINE)
    expect(replaced).not.toContain(SessionSystemPrompt.PARALLEL_TOOLS_LINE)
    // Nothing else in the prompt changes.
    expect(replaced.replace(SessionSystemPrompt.CODEMODE_PARALLEL_LINE, SessionSystemPrompt.PARALLEL_TOOLS_LINE)).toBe(
      base,
    )
  })

  test("keeps the original line unchanged when codeModeParallel is off or execute is not offered", () => {
    const off = SessionSystemPrompt.make(["execute", "subagent"], { codeModeParallel: false })
    expect(off).toBe(SessionSystemPrompt.make(["execute", "subagent"]))
    expect(off).toContain(SessionSystemPrompt.PARALLEL_TOOLS_LINE)
    expect(off).not.toContain(SessionSystemPrompt.CODEMODE_PARALLEL_LINE)

    const withoutExecute = SessionSystemPrompt.make(["read", "edit", "shell"], { codeModeParallel: true })
    expect(withoutExecute).toBe(SessionSystemPrompt.make(["read", "edit", "shell"]))
    expect(withoutExecute).toContain(SessionSystemPrompt.PARALLEL_TOOLS_LINE)
    expect(withoutExecute).not.toContain(SessionSystemPrompt.CODEMODE_PARALLEL_LINE)
  })

  test.each([
    ["gpt", PROMPT_GPT],
    ["gpt-6.2", PROMPT_GPT_6_2],
    ["gpt-astra", PROMPT_ASTRA],
  ] as const)("replaces only the parallel-tool-calls line in the %s override prompt", (_name, template) => {
    const base = SessionSystemPrompt.render(template, ["execute"])
    const replaced = SessionSystemPrompt.render(template, ["execute"], { codeModeParallel: true })

    expect(base).toContain(SessionSystemPrompt.PARALLEL_TOOLS_LINE)
    expect(replaced).toContain(SessionSystemPrompt.CODEMODE_PARALLEL_LINE)
    expect(replaced).not.toContain(SessionSystemPrompt.PARALLEL_TOOLS_LINE)
    expect(replaced.replace(SessionSystemPrompt.CODEMODE_PARALLEL_LINE, SessionSystemPrompt.PARALLEL_TOOLS_LINE)).toBe(
      base,
    )
  })
})
