/// <reference types="node" />
import { PassThrough } from "node:stream";
import { renderToPipeableStream } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";

// Wait for lazy page modules before writing a complete, script-free document.
export function render(path: string) {
  return new Promise<string>((resolve, reject) => {
    const output = new PassThrough();
    let html = "";
    output.setEncoding("utf8");
    output.on("data", chunk => { html += chunk; });
    output.on("end", () => resolve(html));
    output.on("error", reject);
    const stream = renderToPipeableStream(<StaticRouter location={path}><App /></StaticRouter>, {
      onAllReady() { stream.pipe(output); },
      onError: reject,
    });
  });
}
