export * as SessionSystemPrompt from "./system-prompt.js"

import PROMPT from "./runner/prompt/system.txt"

export const PARALLEL_TOOLS_LINE =
  "- Run independent tool calls in parallel. They run at the same time, so they can't depend on each other."

export const CODEMODE_PARALLEL_LINE = [
  "- In Code Mode, every `execute` call is a full model turn, so don't spend one on a single read, search, or shell command. Batch everything a decision needs into one script: run independent calls concurrently with `Promise.allSettled` (one failure won't cancel the rest), and run dependent steps sequentially in the same script. Start a new `execute` only when the next step depends on inspecting the result first:",
  "  ```js",
  "  const [config, usages] = await Promise.allSettled([",
  '    Bun.file("src/config.ts").text(),',
  `    tools.shell({ command: 'rg -n "parseConfig" src/' }),`,
  "  ])",
  "  ```",
].join("\n")

export interface RenderOptions {
  readonly codeModeParallel?: boolean
}

export function make(tools: string[], options?: RenderOptions) {
  return render(PROMPT, tools, options)
}

export function render(prompt: string, tools: string[], options?: RenderOptions) {
  const instructions: string[] = []
  if (tools.includes("shell")) {
    instructions.push(
      "- Prefer dedicated tools over shell commands; fall back to the shell when a tool cannot do what you need.",
      "- Do not chain shell commands with separators like `echo \"====\";` or `printf '---'`; the output becomes noisy in a way that makes the user's side of the conversation worse.",
    )
  }
  if (tools.includes("write")) {
    instructions.push(
      "- Use the write tool to create files or completely replace their content. Prefer using the edit tool for targeted changes.",
    )
  }
  if (tools.includes("edit")) {
    instructions.push(
      "- Use the edit tool for targeted changes to existing text files. It replaces the exact text in `oldString` with `newString`, and the values must differ. By default, `oldString` must occur exactly once. If it occurs multiple times, include more surrounding context to make it unique or set `replaceAll` to true to replace every occurrence.",
    )
  }
  const rendered = prompt.replace("${OPENCODE_TOOL_GUIDANCE}", instructions.join("\n"))
  if (options?.codeModeParallel && tools.includes("execute")) {
    return rendered.replace(PARALLEL_TOOLS_LINE, CODEMODE_PARALLEL_LINE)
  }
  return rendered
}
