#!/usr/bin/env node

import { build as esbuild, version as esbuildVersion } from "esbuild";
import { mkdir, readFile, rm } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { recordProductBuild, reusableProductBuild } from "./product-build-cache.mjs";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const overlayPackageRoot = join(
  projectRoot,
  "packages",
  "harness-overlay",
);
const modelRuntimePackageRoot = join(
  projectRoot,
  "packages",
  "model-runtime",
);
const imGatewayPackageRoot = join(
  projectRoot,
  "packages",
  "im-gateway",
);
const weixinPackageRoot = join(
  projectRoot,
  "packages",
  "im-weixin",
);
const telegramPackageRoot = join(
  projectRoot,
  "packages",
  "im-telegram",
);
const discordPackageRoot = join(
  projectRoot,
  "packages",
  "im-discord",
);
const overlayOutputRoot = join(overlayPackageRoot, "lib");
const modelRuntimeOutputRoot = join(modelRuntimePackageRoot, "lib");
const imGatewayOutputRoot = join(imGatewayPackageRoot, "lib");
const weixinOutputRoot = join(weixinPackageRoot, "lib");
const telegramOutputRoot = join(telegramPackageRoot, "lib");
const discordOutputRoot = join(discordPackageRoot, "lib");
const tsconfigPath = join(projectRoot, "tsconfig.json");
const clientPlatformModules = ["react", "react-dom", "react/jsx-runtime", "@deepseek-ai/dsh-client-ui-primitives/client"];
const cachePath = join(projectRoot, "node_modules", ".cache", "minke", "product-build.json");
const outputPaths = [overlayOutputRoot, modelRuntimeOutputRoot, imGatewayOutputRoot,
  weixinOutputRoot, telegramOutputRoot, discordOutputRoot];
const buildEnvironment = { nodeEnv: process.env.NODE_ENV ?? "production", esbuildVersion,
  node: process.version, platform: process.platform, arch: process.arch };
const buildInputs = new Set([
  "scripts/harness/build-product-packages.mjs", "scripts/harness/product-build-cache.mjs",
  "scripts/harness/runtime-state.mjs", "tsconfig.json", "package.json",
  "pnpm-lock.yaml", "pnpm-workspace.yaml", "node_modules/.modules.yaml",
  ...outputPaths.map(path => join(dirname(path), "package.json")),
]);
if (process.argv.includes("--if-stale") &&
    await reusableProductBuild(projectRoot, cachePath, buildEnvironment, outputPaths)) {
  console.log("Product packages are unchanged; skipped build");
  process.exit(0);
}
async function build(options) {
  const result = await esbuild({ ...options, absWorkingDir: projectRoot, metafile: true });
  for (const path of Object.keys(result.metafile.inputs)) buildInputs.add(path);
  return result;
}

async function readManifest(packageRoot) {
  return JSON.parse(
    await readFile(join(packageRoot, "package.json"), "utf8"),
  );
}

const [
  overlayManifest,
  modelRuntimeManifest,
  imGatewayManifest,
  weixinManifest,
  telegramManifest,
  discordManifest,
] = await Promise.all([
  readManifest(overlayPackageRoot),
  readManifest(modelRuntimePackageRoot),
  readManifest(imGatewayPackageRoot),
  readManifest(weixinPackageRoot),
  readManifest(telegramPackageRoot),
  readManifest(discordPackageRoot),
]);
const overlayPackageId = overlayManifest.name;
const modelRuntimePackageId = modelRuntimeManifest.name;
if (overlayPackageId !== "@lencx/minke-harness-overlay") {
  throw new Error(
    "Minke Harness overlay package name must be @lencx/minke-harness-overlay",
  );
}
if (modelRuntimePackageId !== "@lencx/minke-model-runtime") {
  throw new Error(
    "Minke model runtime package name must be @lencx/minke-model-runtime",
  );
}
const imGatewayPackageId = imGatewayManifest.name;
if (imGatewayPackageId !== "@lencx/minke-im-gateway") {
  throw new Error(
    "Minke IM Gateway package name must be @lencx/minke-im-gateway",
  );
}
const weixinPackageId = weixinManifest.name;
if (weixinPackageId !== "@lencx/minke-im-weixin") {
  throw new Error(
    "Minke Weixin package name must be @lencx/minke-im-weixin",
  );
}
const telegramPackageId = telegramManifest.name;
if (telegramPackageId !== "@lencx/minke-im-telegram") {
  throw new Error(
    "Minke Telegram package name must be @lencx/minke-im-telegram",
  );
}
const discordPackageId = discordManifest.name;
if (discordPackageId !== "@lencx/minke-im-discord") {
  throw new Error(
    "Minke Discord package name must be @lencx/minke-im-discord",
  );
}

await Promise.all([
  rm(imGatewayOutputRoot, { force: true, recursive: true }),
  rm(weixinOutputRoot, { force: true, recursive: true }),
  rm(telegramOutputRoot, { force: true, recursive: true }),
  rm(discordOutputRoot, { force: true, recursive: true }),
]);

await Promise.all([
  mkdir(overlayOutputRoot, { recursive: true }),
  mkdir(modelRuntimeOutputRoot, { recursive: true }),
  mkdir(imGatewayOutputRoot, { recursive: true }),
  mkdir(weixinOutputRoot, { recursive: true }),
  mkdir(telegramOutputRoot, { recursive: true }),
  mkdir(discordOutputRoot, { recursive: true }),
  rm(join(overlayOutputRoot, "model-runtime.js"), { force: true }),
  rm(join(overlayOutputRoot, "model-runtime.js.map"), { force: true }),
]);

await Promise.all([
  build({
    entryPoints: [
      join(weixinPackageRoot, "src", "index.ts"),
    ],
    outfile: join(weixinOutputRoot, "index.js"),
    bundle: true,
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(telegramPackageRoot, "src", "index.ts"),
    ],
    outfile: join(telegramOutputRoot, "index.js"),
    bundle: true,
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(discordPackageRoot, "src", "index.ts"),
    ],
    outfile: join(discordOutputRoot, "index.js"),
    bundle: true,
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(modelRuntimePackageRoot, "src", "core.ts"),
    ],
    outfile: join(modelRuntimeOutputRoot, "index.js"),
    bundle: false,
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(modelRuntimePackageRoot, "src", "contract.ts"),
    ],
    outfile: join(modelRuntimeOutputRoot, "contract.js"),
    bundle: false,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(
        modelRuntimePackageRoot,
        "src",
        "process-environment.ts",
      ),
    ],
    outfile: join(
      modelRuntimeOutputRoot,
      "process-environment.js",
    ),
    bundle: false,
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(modelRuntimePackageRoot, "src", "live.ts"),
    ],
    outfile: join(modelRuntimeOutputRoot, "live.js"),
    bundle: true,
    packages: "external",
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(modelRuntimePackageRoot, "src", "dsh.ts"),
    ],
    outfile: join(modelRuntimeOutputRoot, "dsh.js"),
    bundle: true,
    packages: "external",
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
]);

await Promise.all([
  build({
    entryPoints: [
      join(imGatewayPackageRoot, "src", "index.ts"),
    ],
    outfile: join(imGatewayOutputRoot, "index.js"),
    bundle: true,
    packages: "external",
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(imGatewayPackageRoot, "src", "weixin.ts"),
    ],
    outfile: join(imGatewayOutputRoot, "weixin.js"),
    bundle: true,
    packages: "external",
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(imGatewayPackageRoot, "src", "sqlite.ts"),
    ],
    outfile: join(imGatewayOutputRoot, "sqlite.js"),
    bundle: true,
    packages: "external",
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
]);

async function buildOverlayClient(entry, chunk, definitions = {}) {
  const file = chunk ?? "client.js";
  const registration = `id: ${JSON.stringify(overlayPackageId)}` +
    (chunk === undefined ? "" : `, chunk: ${JSON.stringify(chunk)}`);
  await build({
    entryPoints: [join(overlayPackageRoot, "src", "client", entry)],
    outfile: join(overlayOutputRoot, file),
    bundle: true,
    minify: (process.env.NODE_ENV ?? "production") === "production",
    format: "cjs",
    platform: "browser",
    target: "chrome120",
    tsconfig: tsconfigPath,
    // Bundle RemoteError and its base directly from source. The protocol's
    // full Host entry needs Cordis and generated output.
    alias: {
      "@deepseek-ai/dsh-typert-protocol":
        "@deepseek-ai/dsh-typert-protocol/src/remote-error.ts",
      "@deepseek-ai/dsh-error": join(projectRoot, "vendor/deepseek-harness/packages/util/error/src/index.ts"),
    },
    // Consume the shell's existing components and CSS instead of bundling a
    // second copy of the native controls into the overlay.
    external: clientPlatformModules,
    loader: {
      ".css": "text",
      ".png": "dataurl",
    },
    define: {
      ...definitions,
      __MINKE_DSH_CLIENT_CHUNKS__: "true",
      "process.env.NODE_ENV": JSON.stringify(
        process.env.NODE_ENV ?? "production",
      ),
    },
    banner: {
      js: `window.__ModuleLoader__.load({ ${registration}, factory: (require) => { var module = { exports: {} }; var exports = module.exports;`,
    },
    footer: {
      js: "return module.exports; } });",
    },
    sourcemap: true,
  });

  const clientBundle = await readFile(join(overlayOutputRoot, file), "utf8");
  if (!clientBundle.startsWith("window.__ModuleLoader__.load(")) {
    throw new Error(`Minke overlay ${file} is missing its Harness loader wrapper`);
  }
  if ([...clientBundle.matchAll(/require\(["'](@deepseek-ai\/[^"']+)["']\)/gu)]
    .some(([, specifier]) => !clientPlatformModules.includes(specifier))) {
    throw new Error(`Minke overlay ${file} leaked a non-platform Harness value import`);
  }
}

const syntaxOutputRoot = join(overlayOutputRoot, "syntax");
const filesClientRoot = join(overlayPackageRoot, "src", "client", "tabs", "files");
await rm(syntaxOutputRoot, { recursive: true, force: true });
const syntaxBuild = await build({
  entryPoints: {
    "syntax-engine": join(filesClientRoot, "syntax-highlight.ts"),
    "syntax-worker": join(filesClientRoot, "syntax-worker.ts"),
  },
  outdir: syntaxOutputRoot,
  entryNames: "[name]-[hash]",
  chunkNames: "chunk-[hash]",
  bundle: true,
  splitting: true,
  format: "esm",
  platform: "browser",
  target: "chrome120",
  tsconfig: tsconfigPath,
  minify: buildEnvironment.nodeEnv === "production",
});
const syntaxFiles = Object.keys(syntaxBuild.metafile.outputs).map(path => basename(path));
const syntaxEngine = syntaxFiles.find(name => name.startsWith("syntax-engine-"));
const syntaxWorker = syntaxFiles.find(name => name.startsWith("syntax-worker-"));
if (syntaxEngine === undefined || syntaxWorker === undefined) {
  throw new Error("Minke Files syntax build did not emit both entry points");
}

await Promise.all([
  build({
    entryPoints: [join(overlayPackageRoot, "src", "index.ts")],
    outfile: join(overlayOutputRoot, "index.js"),
    bundle: true,
    packages: "external",
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  build({
    entryPoints: [
      join(
        overlayPackageRoot,
        "src",
        "web-search",
        "index.ts",
      ),
    ],
    outfile: join(overlayOutputRoot, "web-search.js"),
    bundle: true,
    packages: "external",
    format: "esm",
    platform: "node",
    target: "es2022",
    tsconfig: tsconfigPath,
    sourcemap: true,
  }),
  buildOverlayClient("index.tsx"),
  buildOverlayClient("tabs/files/file-icon-loader.ts", "client.file-icons.js"),
  buildOverlayClient("tabs/files/syntax-worker-client.ts", "client.syntax-highlight.js", {
    __MINKE_SYNTAX_ENGINE_FILE__: JSON.stringify(syntaxEngine),
    __MINKE_SYNTAX_WORKER_FILE__: JSON.stringify(syntaxWorker),
  }),
]);

console.log(
  `Built ${modelRuntimePackageId} in ${modelRuntimeOutputRoot}`,
);
console.log(
  `Built ${imGatewayPackageId} in ${imGatewayOutputRoot}`,
);
console.log(`Built ${weixinPackageId} in ${weixinOutputRoot}`);
console.log(`Built ${telegramPackageId} in ${telegramOutputRoot}`);
console.log(`Built ${discordPackageId} in ${discordOutputRoot}`);
console.log(`Built ${overlayPackageId} in ${overlayOutputRoot}`);
await recordProductBuild(projectRoot, cachePath, buildEnvironment, [...buildInputs], outputPaths);
