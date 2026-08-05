#!/usr/bin/env node
/**
 * Génère l'application Focusly en version 100% hors-ligne puis prépare l'APK Android.
 *
 *   node scripts/build-mobile.mjs          -> export statique + projet Android prêt
 *   node scripts/build-mobile.mjs --apk    -> compile en plus l'APK (nécessite JDK 17 + SDK Android)
 *
 * Les routes API sont retirées le temps de l'export : l'APK ne dépend d'aucun serveur.
 */
import { execSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync, cpSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const apiDir = resolve(root, "src/app/api");
const stash = resolve(root, ".mobile-stash/api");
const outDir = resolve(root, "out");
const wantsApk = process.argv.includes("--apk");

const run = (command, env = {}) => {
  console.log(`\n\u001b[35m→ ${command}\u001b[0m`);
  execSync(command, { stdio: "inherit", env: { ...process.env, ...env } });
};

const restoreApi = () => {
  if (existsSync(stash)) {
    if (existsSync(apiDir)) rmSync(apiDir, { recursive: true, force: true });
    renameSync(stash, apiDir);
    rmSync(resolve(root, ".mobile-stash"), { recursive: true, force: true });
  }
};

process.on("exit", restoreApi);
process.on("SIGINT", () => { restoreApi(); process.exit(1); });

try {
  console.log("\u001b[36m\nFocusly · construction de la version mobile hors-ligne\u001b[0m");

  rmSync(outDir, { recursive: true, force: true });
  rmSync(resolve(root, ".next-mobile"), { recursive: true, force: true });

  if (existsSync(apiDir)) {
    mkdirSync(resolve(root, ".mobile-stash"), { recursive: true });
    renameSync(apiDir, stash);
  }

  run("npx next build", { MOBILE_EXPORT: "1", NEXT_PUBLIC_MOBILE: "1" });
  restoreApi();

  // Selon la version de Next, l'export atterrit dans out/, distDir/out ou directement dans distDir.
  for (const candidate of [resolve(root, ".next-mobile/out"), resolve(root, ".next-mobile")]) {
    if (!existsSync(outDir) && existsSync(resolve(candidate, "index.html"))) {
      cpSync(candidate, outDir, { recursive: true });
    }
  }
  if (!existsSync(resolve(outDir, "index.html"))) {
    throw new Error("L'export statique n'a pas généré de page index.html.");
  }

  if (!existsSync(resolve(root, "android"))) {
    run("npx cap add android");
  }
  run("npx cap sync android");

  if (wantsApk) {
    const gradle = process.platform === "win32" ? "gradlew.bat" : "./gradlew";
    run(`cd android && ${gradle} assembleDebug`);
    console.log("\n\u001b[32m✓ APK généré : android/app/build/outputs/apk/debug/app-debug.apk\u001b[0m");
  } else {
    console.log("\n\u001b[32m✓ Projet Android prêt.\u001b[0m");
    console.log("  • APK debug   : cd android && ./gradlew assembleDebug");
    console.log("  • Android Studio : npx cap open android");
  }
} catch (error) {
  restoreApi();
  console.error(`\n\u001b[31m✗ Échec : ${error.message}\u001b[0m`);
  process.exit(1);
}
