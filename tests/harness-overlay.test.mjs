import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  aboutMetadata,
  aboutTagline,
  DEEPSEEK_HARNESS_URL,
  MINKE_PROJECT_URL,
  platformLabel,
} from "@minke/harness-overlay/client/about/model.ts";
import {
  en as aboutEn,
  zh as aboutZh,
} from "@minke/harness-overlay/client/about/locales.ts";
import {
  desktopAboutInfo,
} from "@minke/harness-overlay/client/desktop/index.ts";
import {
  createNewSessionShortcutAction,
} from "@minke/harness-overlay/client/shortcuts/install.tsx";
import { MinkeBrandMark, MinkeBrandName } from "@minke/harness-overlay/client/brand/MinkeBrand.tsx";

const manifest = JSON.parse(
  readFileSync(
    new URL("../packages/harness-overlay/package.json", import.meta.url),
    "utf8",
  ),
);
const overlayRequire = createRequire(
  new URL(
    "../packages/harness-overlay/package.json",
    import.meta.url,
  ),
);
const installedCordisManifest =
  overlayRequire("@deepseek-ai/cordis/package.json");
const installedShortcutsManifest =
  overlayRequire("@deepseek-ai/dsh-client-shortcuts/package.json");
const remoteAccessManifest = JSON.parse(
  readFileSync(
    new URL("../packages/remote-access/package.json", import.meta.url),
    "utf8",
  ),
);
const modelRuntimeManifest = JSON.parse(
  readFileSync(
    new URL("../packages/model-runtime/package.json", import.meta.url),
    "utf8",
  ),
);
const cordisManifest = JSON.parse(
  readFileSync(
    new URL(
      "../vendor/deepseek-harness/vendor/cordis/package.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const shortcutsManifest = JSON.parse(
  readFileSync(
    new URL(
      "../vendor/deepseek-harness/packages/client/shortcuts/package.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const contract = JSON.parse(
  readFileSync(
    new URL("../config/harness-runtime.json", import.meta.url),
    "utf8",
  ),
);
const patch = readFileSync(
  new URL("../packages/harness-overlay/cordis.patch.yml", import.meta.url),
  "utf8",
);
const bundle = readFileSync(
  new URL("../packages/harness-overlay/lib/client.js", import.meta.url),
  "utf8",
);
const modelRuntimeBundle = readFileSync(
  new URL(
    "../packages/model-runtime/lib/dsh.js",
    import.meta.url,
  ),
  "utf8",
);
const clientSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/index.tsx",
    import.meta.url,
  ),
  "utf8",
);
const aboutInstallSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/about/install.tsx",
    import.meta.url,
  ),
  "utf8",
);
const commandPaletteSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/palette/CommandPalette.tsx",
    import.meta.url,
  ),
  "utf8",
);
const commandPaletteSearchSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/palette/search.ts",
    import.meta.url,
  ),
  "utf8",
);
const onboardingInstallSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/onboarding/install.tsx",
    import.meta.url,
  ),
  "utf8",
);
const brandInstallSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/brand/install.tsx",
    import.meta.url,
  ),
  "utf8",
);
const shortcutInstallSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/shortcuts/install.tsx",
    import.meta.url,
  ),
  "utf8",
);
const tabsInstallSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/tabs/install.tsx",
    import.meta.url,
  ),
  "utf8",
);
const aboutStylesSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/about/styles.css",
    import.meta.url,
  ),
  "utf8",
);
const aboutViewSource = readFileSync(
  new URL(
    "../packages/harness-overlay/src/client/about/view.tsx",
    import.meta.url,
  ),
  "utf8",
);
const productBuildSource = readFileSync(
  new URL(
    "../scripts/harness/build-product-packages.mjs",
    import.meta.url,
  ),
  "utf8",
);
const tabsCoreSource = [
  "index.ts",
  "locales.ts",
  "styles.ts",
  "types.ts",
].map((name) =>
  readFileSync(
    new URL(
      `../packages/harness-overlay/src/client/tabs/${name}`,
      import.meta.url,
    ),
    "utf8",
  ),
).join("\n");

test("the client entry stays a composition root", () => {
  for (const installer of [
    "installDesktopClient",
    "installAbout",
    "installDataHome",
    "installBrand",
    "installPwa",
    "installLocalModel",
    "installRemote",
    "installTabs",
    "installShortcuts",
    "installOnboarding",
  ]) {
    assert.match(clientSource, new RegExp(`${installer}\\(ctx`, "u"));
  }
  assert.doesNotMatch(
    clientSource,
    /ctx\.slots\.(?:inject|register)|new (?:ShortcutRuntime|TabsRuntime)|runtime\.register/u,
  );
});

test("the Web projection shadows official DSH brand slots with Minke", () => {
  for (const slot of [
    "conversation.hero.brand.mark",
    "sidebar.brand.mark",
    "sidebar.brand.name",
  ]) {
    assert.match(brandInstallSource, new RegExp(slot, "u"));
  }
  assert.match(
    brandInstallSource,
    /MINKE_BRAND_PRIORITY\s*=\s*-100/u,
  );
  const brandMark = renderToStaticMarkup(createElement(MinkeBrandMark, { size: 24 }));
  assert.match(brandMark, /viewBox="0 0 832 832"/u);
  assert.match(brandMark, /fill="#0e1324"/u);
  assert.match(brandMark, /fill="#fdfdfd"/u);
  assert.equal(renderToStaticMarkup(createElement(MinkeBrandName)), "<span>Minke</span>");
});

test("product capability packages follow the shared naming convention", () => {
  assert.equal(manifest.name, "@lencx/minke-harness-overlay");
  assert.equal(
    remoteAccessManifest.name,
    "@lencx/minke-remote-access",
  );
  assert.equal(
    modelRuntimeManifest.name,
    "@lencx/minke-model-runtime",
  );
  assert.equal(
    contract.productBundle.packageName,
    "@lencx/minke-harness-overlay",
  );
  assert.equal(
    manifest.exports["./web-search"],
    "./lib/web-search.js",
  );
  assert.match(patch, /name: '@lencx\/minke-harness-overlay'/u);
  assert.doesNotMatch(
    `${JSON.stringify(manifest)}\n${JSON.stringify(contract)}\n${patch}`,
    /@minke\//u,
  );
  assert.ok(
    manifest.dsh.client.inject.includes(
      "@deepseek-ai/dsh-client-ui-theme",
    ),
  );
  assert.ok(
    manifest.dsh.client.inject.includes(
      "@deepseek-ai/dsh-client-ui-layout",
    ),
  );
  assert.ok(
    manifest.dsh.client.inject.includes(
      "@deepseek-ai/dsh-client-ui-sidebar",
    ),
  );
  assert.ok(
    manifest.dsh.client.inject.includes(
      "@deepseek-ai/dsh-client-ui-workspace",
    ),
  );
  assert.ok(
    manifest.dsh.client.inject.includes(
      "@deepseek-ai/dsh-api-session-controller",
    ),
  );
  assert.ok(
    manifest.dsh.client.inject.includes(
      "@deepseek-ai/dsh-api-remotes",
    ),
  );
  assert.ok(manifest.dsh.client.inject.includes("@deepseek-ai/dsh-session-log-export"));
  assert.ok(
    !manifest.dsh.client.inject.includes(
      "@deepseek-ai/dsh-client-runtime",
    ),
  );
  assert.equal(manifest.exports["./model-runtime"], undefined);
  assert.equal(
    modelRuntimeManifest.exports["./dsh"].default,
    "./lib/dsh.js",
  );
  assert.equal(
    manifest.dependencies["@lencx/minke-model-runtime"],
    "workspace:*",
  );
  assert.equal(
    manifest.dependencies["@lencx/minke-remote-access"],
    "workspace:*",
  );
  assert.equal(
    manifest.peerDependencies["@deepseek-ai/dsh-llm"],
    contract.packageVersion,
  );
  assert.equal(
    manifest.peerDependencies[
      "@deepseek-ai/dsh-typert-protocol"
    ],
    contract.packageVersion,
  );
  assert.equal(
    manifest.peerDependenciesMeta["@deepseek-ai/dsh-llm"].optional,
    true,
  );
  assert.equal(
    manifest.peerDependenciesMeta[
      "@deepseek-ai/dsh-typert-protocol"
    ].optional,
    true,
  );
  assert.equal(
    manifest.devDependencies["@deepseek-ai/cordis"],
    cordisManifest.version,
  );
  assert.equal(
    manifest.devDependencies["@deepseek-ai/dsh-client-shortcuts"],
    shortcutsManifest.version,
  );
  assert.equal(installedCordisManifest.version, cordisManifest.version);
  assert.equal(
    installedShortcutsManifest.version,
    shortcutsManifest.version,
  );
  assert.deepEqual(
    contract.productBundle.workspaceRuntimePackages,
    [
      {
        packageName: "@lencx/minke-model-runtime",
        packagePath: "packages/model-runtime",
      },
    ],
  );
  assert.deepEqual(contract.productBundle.runtimePackages, []);
  assert.match(
    manifest.devDependencies?.["@lucide/icons"] ?? "",
    /^\d+\.\d+\.\d+$/u,
  );
  assert.equal(
    manifest.devDependencies?.["@iconify-json/vscode-icons"],
    "1.2.73",
  );
  assert.equal(manifest.devDependencies?.shiki, "4.4.3");
  assert.equal(manifest.devDependencies?.codemirror, "6.0.2");
  assert.equal(
    manifest.devDependencies?.["@codemirror/state"],
    "6.7.1",
  );
  assert.equal(
    manifest.devDependencies?.["@codemirror/view"],
    "6.43.9",
  );
});

test("the product overlay leaves product subagents on demand and composes the model runtime", () => {
  assert.doesNotMatch(
    patch,
    /@deepseek-ai\/dsh-subagent-(?:codex|claude-code)/u,
  );
  assert.doesNotMatch(
    patch,
    /toolName: subagent_(?:codex|claude_code)/u,
  );
  assert.match(
    patch,
    /id: llm-pi-ai[\s\S]*name: '@lencx\/minke-model-runtime\/dsh'/u,
  );
  assert.doesNotMatch(
    patch,
    /^\s+(?:lmStudio|ollama):/mu,
    "local defaults belong to the runtime schema, not a command-line config override",
  );
  assert.doesNotMatch(
    patch,
    /MINKE_LM_STUDIO_PROVIDERS|MINKE_LM_STUDIO_API_KEY/u,
  );
});

test("Minke registers minke_web_search without replacing native web tools", () => {
  assert.match(
    patch,
    /id: minke-web-search[\s\S]*name: '@lencx\/minke-harness-overlay\/web-search'[\s\S]*disabled: !!js process\.env\.MINKE_WEB_SEARCH_FALLBACK_ENABLED === '0'/u,
    "the product must gate its independent fallback tool",
  );
  assert.doesNotMatch(
    patch,
    /DEEPSEEK_API_KEY|apiKeyEnv:/u,
    "minke_web_search must not depend on a model-provider credential",
  );
  assert.doesNotMatch(
    patch,
    /- id: web-search-deepseek\s+disabled: true/u,
    "Minke must preserve the native web_search provider",
  );
  assert.doesNotMatch(
    patch,
    /- id: web\s+config:\s+\{\}/u,
    "Minke must not clear native web provider selection",
  );
});

test("the model runtime uses DSH services and keeps local secrets out of profiles", () => {
  const exposedSettingsRegistration =
    /installSettingsSection|settings\.register/u;
  assert.match(
    "installSettingsSection(ctx, namespace, Config, config, hooks)",
    exposedSettingsRegistration,
  );
  assert.match(
    modelRuntimeBundle,
    /@deepseek-ai\/dsh-llm-pi-ai/u,
  );
  assert.match(modelRuntimeBundle, /ctx\.subprocess/u);
  assert.match(modelRuntimeBundle, /ctx\.credentials\.resolve/u);
  assert.match(modelRuntimeBundle, /ensure-running/u);
  assert.match(modelRuntimeBundle, /openAICompatible/u);
  assert.match(modelRuntimeBundle, /\/api\/v1\/models/u);
  // Native adapter capacity, cancellation and retry behavior are exercised by
  // model-runtime-startup.test.mjs; the retired stream hook is not a contract.
  assert.doesNotMatch(
    modelRuntimeBundle,
    /node:child_process|execFile|spawnSync|settings\.(?:update|mutate)/u,
  );
  assert.doesNotMatch(
    modelRuntimeBundle,
    exposedSettingsRegistration,
    "desktop-owned model settings must not become browser-exposed Harness settings",
  );
});

test("the built client half is a Harness module-loader bundle", () => {
  assert.match(
    bundle,
    /^window\.__ModuleLoader__\.load\(\{ id: "@lencx\/minke-harness-overlay"/u,
  );
  assert.match(bundle, /data-minke-settings/u);
  assert.doesNotMatch(bundle, /IconKeyboardOutline16/u);
  assert.match(
    bundle,
    /minke-overlay: \$\{[\w$]+\} tabs runtime/u,
  );
  assert.match(
    bundle,
    /minke-overlay: \$\{[\w$]+\} Files tab renderer/u,
  );
  assert.match(bundle, /minke-files-row/u);
  assert.match(bundle, /minke-files-tree/u);
  assert.match(bundle, /minke-files-preview/u);
  assert.match(bundle, /minke-files-preview-resize/u);
  assert.match(
    bundle,
    /["']data-highlighter["']:\s*["']shiki["']/u,
  );
  assert.match(bundle, /github-dark-default/u);
  assert.match(bundle, /data-editor/u);
  assert.match(bundle, /codemirror/u);
  assert.match(bundle, /minke-vscode-file-icon/u);
  const fileIconChunk = readFileSync(
    new URL("../packages/harness-overlay/lib/client.file-icons.js", import.meta.url),
    "utf8",
  );
  assert.match(fileIconChunk, /file-type-rust/u);
  assert.match(
    bundle,
    /minke-overlay: \$\{[\w$]+\} Terminal tab renderer/u,
  );
  assert.match(bundle, /minke-terminal/u);
  assert.match(
    bundle,
    /minke-overlay: \$\{[\w$]+\} Web tab renderer/u,
  );
  assert.match(bundle, /minke-overlay: Web link tabs/u);
  assert.match(bundle, /minke-overlay: session header action styles/u);
  assert.match(bundle, /minke-tabs-toggle/u);
  assert.doesNotMatch(bundle, /data-minke-session-log-action/u);
  assert.match(bundle, /conversation\.session\.header\.utilities/u);
  assert.doesNotMatch(
    bundle,
    /minke-overlay: conversation outline styles|data-minke-conversation-outline/u,
    "alpha.2 TurnNavigator owns conversation navigation",
  );
  assert.match(bundle, /minke-tabs-panel/u);
  assert.match(bundle, /sidebar\.footer\.action/u);
  assert.match(bundle, /data-minke-about-trigger/u);
  assert.match(bundle, /data-minke-about-dialog/u);
  assert.match(bundle, /data:image\/png;base64/u);
  assert.deepEqual(
    [...new Set([...bundle.matchAll(/require\(["'](@deepseek-ai\/[^"']+)["']\)/gu)].map(([, id]) => id))],
    ["@deepseek-ai/dsh-client-ui-primitives/client"],
    "only the shared native UI platform module may remain external",
  );
});

function inspectBuiltConnectionsBundle(source) {
  const required = [
    "minke-remote--connections",
    "Disable remote access before changing the connection configuration",
    "Create a locally managed Tunnel",
    "authorization-cookie/validating-json/#get-your-aud-tag",
  ];
  const forbidden = [
    "minke-remote--hub",
    "minke-remote__advanced-toggle",
  ];
  return {
    forbiddenPresent: forbidden.filter((marker) =>
      source.includes(marker)
    ),
    requiredMissing: required.filter((marker) =>
      !source.includes(marker)
    ),
  };
}

test("the built Connections bundle exposes complete Remote access configuration", () => {
  assert.deepEqual(
    inspectBuiltConnectionsBundle(bundle),
    {
      forbiddenPresent: [],
      requiredMissing: [],
    },
  );
});

test("About uses the public sidebar action and packaged desktop metadata", () => {
  assert.match(
    aboutInstallSource,
    /ctx\.slots\.inject\("sidebar\.footer\.action"[\s\S]*name:\s*"sidebar\.footer\.action"[\s\S]*id:\s*"minke-about"[\s\S]*order:\s*100/u,
  );
  assert.match(aboutInstallSource, /desktopAboutInfo\(\)/u);
  assert.match(aboutInstallSource, /installAboutStyles\(\)/u);
  assert.match(
    productBuildSource,
    /loader:\s*\{[\s\S]*"\.png":\s*"dataurl"/u,
  );

  const info = desktopAboutInfo({
    minkeDesktop: {
      about: {
        productName: "Minke",
        version: "0.1.0",
        platform: "darwin",
        arch: "arm64",
      },
    },
  });
  assert.deepEqual(info, {
    available: true,
    productName: "Minke",
    version: "0.1.0",
    platform: "darwin",
    arch: "arm64",
  });
  assert.equal(platformLabel(info.platform), "macOS");

  const t = (key, params) =>
    aboutZh[key].replace(/\{(\w+)\}/gu, (match, name) =>
      params !== undefined && Object.hasOwn(params, name)
        ? String(params[name])
        : match,
    );
  assert.equal(
    aboutMetadata(info, t),
    "版本 0.1.0 · macOS · arm64",
  );
  assert.deepEqual(aboutTagline(t), [
    "为 ",
    " 打造的原生桌面工作空间",
  ]);
  assert.match(aboutViewSource, /data-minke-about-dialog/u);
  assert.match(aboutViewSource, /role="dialog"/u);
  assert.match(aboutViewSource, /aria-modal="true"/u);
  assert.match(aboutViewSource, /aria-label=\{info\.productName\}/u);
  assert.match(aboutViewSource, /aria-describedby=/u);
  assert.match(aboutViewSource, /event\.key === "Escape"/u);
  assert.match(aboutViewSource, /event\.key !== "Tab"/u);
  assert.match(aboutViewSource, /triggerRef\.current\?\.focus\(\)/u);
  assert.match(aboutViewSource, /t\("iconAlt"\)/u);
  assert.match(aboutViewSource, /t\("community"\)/u);
  assert.match(aboutViewSource, /t\("project"\)/u);
  assert.match(aboutViewSource, /t\("harness"\)/u);
  assert.match(aboutViewSource, /function GitHubMark/u);
  assert.doesNotMatch(
    aboutViewSource,
    /minke-about__description|minke-about__title|t\("description"\)/u,
  );
  assert.match(
    aboutViewSource,
    /minke-about__copy[\s\S]*minke-about__actions[\s\S]*minke-about__community/u,
  );
  assert.doesNotMatch(
    aboutViewSource,
    /icon=\{ExternalLink\}|t\("license"\)/u,
  );

  assert.equal(aboutEn.trigger, "About Minke");
  assert.equal(aboutZh.trigger, "关于 Minke");
  assert.equal(
    aboutEn.tagline,
    "A native desktop workspace for {harness}",
  );
  assert.equal(
    aboutZh.tagline,
    "为 {harness} 打造的原生桌面工作空间",
  );
  assert.equal(aboutEn.project, "Minke");
  assert.equal(aboutZh.project, "Minke");
  assert.equal(Object.hasOwn(aboutEn, "title"), false);
  assert.equal(Object.hasOwn(aboutZh, "title"), false);
  assert.equal(Object.hasOwn(aboutEn, "description"), false);
  assert.equal(Object.hasOwn(aboutZh, "description"), false);
  assert.equal(Object.hasOwn(aboutEn, "license"), false);
  assert.equal(Object.hasOwn(aboutZh, "license"), false);
  assert.deepEqual(
    [MINKE_PROJECT_URL, DEEPSEEK_HARNESS_URL],
    [
      "https://github.com/lencx/Minke",
      "https://github.com/deepseek-ai/deepseek-harness",
    ],
  );
  assert.match(
    aboutStylesSource,
    /\.minke-about\s*\{[\s\S]*justify-content:\s*flex-end/u,
  );
  assert.match(
    aboutStylesSource,
    /\.minke-about__actions\s*\{[\s\S]*justify-content:\s*center[\s\S]*margin:\s*0/u,
  );
  // Footer alignment is checked at multiple row heights in Electron by
  // about-update-layout-runtime.cjs, rather than fixing a CSS pixel offset.
  assert.match(
    aboutStylesSource,
    /\[data-slot="sidebar\.settings"\]\)\s*\{[\s\S]*padding-right:\s*40px/u,
  );
  assert.match(
    aboutStylesSource,
    /\.minke-about__tagline\s*\{[\s\S]*max-width:\s*100%[\s\S]*text-wrap:\s*balance/u,
  );
  assert.doesNotMatch(
    aboutStylesSource,
    /\.minke-about__(?:description|title)/u,
  );
  assert.match(
    aboutStylesSource,
    /\.minke-about__community\s*\{[\s\S]*padding-top:\s*14px[\s\S]*border-top:\s*1px solid var\(--dsw-alias-border-l2\)[\s\S]*font-size:\s*11px[\s\S]*text-align:\s*center/u,
  );
  assert.match(
    aboutStylesSource,
    /@media \(prefers-reduced-motion:\s*reduce\)/u,
  );
});

test("About stays hidden when desktop metadata is unavailable", () => {
  assert.deepEqual(desktopAboutInfo({}), {
    available: false,
    productName: "Minke",
    version: "",
    platform: "",
    arch: "",
  });
  assert.deepEqual(
    desktopAboutInfo({
      minkeDesktop: {
        about: {
          productName: "Minke",
          version: "",
          platform: "darwin",
          arch: "arm64",
        },
      },
    }),
    {
      available: false,
      productName: "Minke",
      version: "",
      platform: "",
      arch: "",
    },
  );
});

test("Tabs stays generic while content types register as adapters", () => {
  assert.match(
    tabsInstallSource,
    /new TabsRuntime\([\s\S]*new TabRendererRegistry\(\)[\s\S]*new FilesTabsController[\s\S]*new WebTabsController[\s\S]*new TerminalTabsController/u,
  );
  assert.match(
    tabsInstallSource,
    /createFilesTabRenderer\(\s*filesTabs,\s*codeThemes,\s*filesT,\s*\)/u,
  );
  assert.doesNotMatch(
    tabsInstallSource,
    /installConversationFileRouter|ctx\.workspaces/u,
    "alpha.2 owns tool-file link routing; Minke must not monkeypatch the removed workspaces service",
  );
  assert.match(
    tabsInstallSource,
    /createWebTabRenderer\(webTabs,\s*webT\)/u,
  );
  assert.match(
    tabsInstallSource,
    /ctx\.layout\.openRightbar\.bind\(ctx\.layout\)/u,
    "right Tabs must open the native rightbar track through its public transition",
  );
  assert.match(
    tabsInstallSource,
    /ctx\.layout\.closeRightbar\.bind\(ctx\.layout\)/u,
    "right Tabs must close the native rightbar track through its public transition",
  );
  assert.doesNotMatch(
    tabsInstallSource,
    /installDetailsTabs|installDetailsTabStyles|ctx\.layout\.setDetails|setRightTrackWidth/u,
    "production Tabs must not depend on the removed private Details controller or presentation slot",
  );
  assert.match(
    tabsInstallSource,
    /name:\s*"shell\.overlay"[\s\S]*id:\s*"minke-tabs-right"[\s\S]*id:\s*"minke-tabs-bottom"/u,
  );
  assert.match(
    tabsInstallSource,
    /name:\s*"conversation\.session\.header\.utilities"[\s\S]*?id:\s*"minke-tabs-toggle"[\s\S]*?TabsHeaderAction as ComponentType<never>/u,
    "active layout controls belong to the Session Header utility flow",
  );
  assert.doesNotMatch(tabsInstallSource, /ResourceTabs|resource-tabs/u);
  assert.doesNotMatch(
    tabsCoreSource,
    /from\s+["']\.\/(?:terminal|web)\//u,
  );
  assert.match(tabsInstallSource, /installTerminalTabStyles\(\)/u);
  assert.match(tabsInstallSource, /installFilesTabStyles\(\)/u);
  assert.match(tabsInstallSource, /installWebTabStyles\(\)/u);
  assert.match(tabsInstallSource, /FILES_TABS_NAMESPACE/u);
  assert.match(tabsInstallSource, /TERMINAL_TABS_NAMESPACE/u);
  assert.match(tabsInstallSource, /WEB_TABS_NAMESPACE/u);
});

test("desktop Session export retains the upstream DSH action", () => {
  assert.doesNotMatch(
    tabsInstallSource,
    /id:\s*"session-log-download"/u,
  );
  assert.doesNotMatch(
    tabsInstallSource,
    /SessionLogHeaderAction as ComponentType<never>/u,
  );
  assert.match(
    tabsInstallSource,
    /name:\s*"conversation\.session\.header\.utilities"[\s\S]*?id:\s*"minke-tabs-toggle"[\s\S]*?inject:\s*\(\)\s*=>\s*\(\{[\s\S]*?runtimes,[\s\S]*?presentation:\s*rightHost,[\s\S]*?\}\)[\s\S]*?TabsHeaderAction as ComponentType<never>/u,
    "active Session controls must participate in the Header utility flow",
  );
  assert.match(
    tabsInstallSource,
    /name:\s*"shell\.overlay"[\s\S]*?id:\s*"minke-tabs-new-session-toggle"[\s\S]*?inject:\s*\(\)\s*=>\s*\(\{[\s\S]*?runtimes,[\s\S]*?presentation:\s*rightHost,[\s\S]*?\}\)[\s\S]*?NewSessionTabsHeaderAction as ComponentType<never>/u,
    "blank Sessions need one overlay fallback while Header chrome is absent",
  );
  assert.doesNotMatch(tabsInstallSource, /id:\s*"minke-tabs-placement"/u);
  assert.doesNotMatch(bundle, /data-minke-session-log-download/u);
});

test("Mod+S toggles the upstream sidebar through the public layout service", () => {
  assert.match(
    shortcutInstallSource,
    /id:\s*"sidebar\.toggle"[\s\S]*defaultBinding:\s*DEFAULT_SHORTCUT_BINDINGS\["sidebar\.toggle"\][\s\S]*ctx\.layout\.toggleSidebar\(\)/u,
  );
  assert.match(bundle, /sidebar\.toggle/u);
  assert.match(bundle, /Mod\+S/u);
  assert.match(bundle, /layout\.toggleSidebar\(\)/u);
});

test("New Session uses alpha.2 uiWorkspace navigation", () => {
  const starts = [];
  const action = createNewSessionShortcutAction(
    {
      startSession(workspaceId) {
        starts.push(workspaceId);
      },
    },
    (key) => `shortcut:${key}`,
    (key) => `palette:${key}`,
  );
  assert.equal(action.id, "session.new");
  assert.equal(action.label(), "shortcut:action.newSession");
  assert.equal(action.order, 10);
  assert.equal(action.palette.group, "session");
  assert.equal(action.palette.order, 10);
  assert.deepEqual(action.palette.keywords(), [
    "palette:keywords.newSession",
  ]);
  action.run();
  assert.deepEqual(starts, [undefined]);
});

test("Mod+P toggles the resident right sidebar through Tabs runtime", () => {
  assert.match(
    shortcutInstallSource,
    /id:\s*"tabs\.toggle"[\s\S]*defaultBinding:\s*DEFAULT_SHORTCUT_BINDINGS\["tabs\.toggle"\][\s\S]*tabsRuntimes\.right\.toggle\(\)/u,
  );
  assert.match(bundle, /tabs\.toggle/u);
  assert.match(bundle, /Mod\+P/u);
});

test("right and bottom panels own separate Tabs workspaces", () => {
  assert.match(
    tabsInstallSource,
    /const rightTabs = new TabsRuntime\([\s\S]*const bottomTabs = new TabsRuntime\(/u,
  );
  assert.match(
    tabsInstallSource,
    /const bottomTabs = new TabsRuntime\([\s\S]*idPrefix:\s*"bottom-"/u,
  );
  assert.match(
    tabsInstallSource,
    /createTabsWorkspace\(\s*rightTabs,\s*"right",?\s*\)[\s\S]*createTabsWorkspace\(\s*bottomTabs,\s*"bottom",?\s*\)/u,
  );
  assert.match(
    tabsInstallSource,
    /id:\s*"minke-tabs-right"[\s\S]*placement:\s*"right"[\s\S]*id:\s*"minke-tabs-bottom"[\s\S]*placement:\s*"bottom"/u,
  );
});

test("Mod+B toggles the independent bottom Tabs panel", () => {
  assert.match(
    shortcutInstallSource,
    /id:\s*"tabs\.bottom\.toggle"[\s\S]*defaultBinding:\s*DEFAULT_SHORTCUT_BINDINGS\["tabs\.bottom\.toggle"\][\s\S]*tabsRuntimes\.toggleBottom\(\)/u,
  );
  assert.match(bundle, /tabs\.bottom\.toggle/u);
  assert.match(bundle, /Mod\+B/u);
});

test("the global command palette maps product actions without replacing slash commands", () => {
  assert.match(
    shortcutInstallSource,
    /id:\s*"minke-command-palette"[\s\S]*CommandPalette as ComponentType<never>/u,
  );
  assert.match(
    shortcutInstallSource,
    /id:\s*"palette\.open"[\s\S]*DEFAULT_SHORTCUT_BINDINGS\["palette\.open"\][\s\S]*commandPalette\.toggle\(\)/u,
  );
  assert.match(
    shortcutInstallSource,
    /createCommandPaletteRuntime\(\s*runtime,\s*\(\) => !hasOpenModalSurface\(\)/u,
    "all palette triggers must respect the active modal surface",
  );
  assert.match(
    shortcutInstallSource,
    /runtime\.onBeforeInvoke\([\s\S]*id !== "palette\.open"[\s\S]*commandPalette\.close\(\)/u,
    "other global actions must dismiss the palette before they run",
  );
  assert.match(
    shortcutInstallSource,
    /"files\.open"[\s\S]*tabsRuntimes\.workspaces\.right[\s\S]*"terminal\.open"[\s\S]*tabsRuntimes\.workspaces\.bottom[\s\S]*"browser\.open"[\s\S]*tabsRuntimes\.workspaces\.right[\s\S]*"plugins\.browse"[\s\S]*tabsRuntimes\.workspaces\.right/u,
  );
  assert.match(
    shortcutInstallSource,
    /const observeSessionSelection[\s\S]*sessionNavigation\.observe\([\s\S]*commandPalette\.refresh\(\)[\s\S]*ctx\.sessions\.list\.subscribe\(\s*observeSessionSelection/u,
    "session history must update before palette availability is refreshed",
  );
  assert.match(
    commandPaletteSource,
    /const onKeyDown[\s\S]*if \(event\.nativeEvent\.isComposing\) return;[\s\S]*event\.key === "ArrowDown"/u,
    "IME composition keys must bypass palette navigation",
  );
  assert.match(
    commandPaletteSource,
    /runtime\.onBeforeClose\([\s\S]*target\?\.isConnected[\s\S]*target\.focus\(\)/u,
    "prior focus must be restored before an action claims final focus",
  );
  assert.match(commandPaletteSearchSource, /\.toLowerCase\(\)/u);
  assert.doesNotMatch(
    commandPaletteSearchSource,
    /\.toLocaleLowerCase\(\)/u,
    "palette search must not depend on the host locale",
  );
  assert.doesNotMatch(shortcutInstallSource, /CommandUiRuntime|commandUi/u);
  assert.match(bundle, /Mod\+K/u);
});

test("Minke bypasses the upstream internal-testing notice through slot shadowing", () => {
  assert.match(
    onboardingInstallSource,
    /ctx\.slots\.inject\("settings\.onboarding"/u,
  );
  assert.match(
    onboardingInstallSource,
    /name:\s*"settings\.onboarding"[\s\S]*id:\s*"welcome-notice"[\s\S]*priority:\s*-100/u,
  );
  assert.match(bundle, /settings\.onboarding/u);
  assert.match(bundle, /welcome-notice/u);
});
