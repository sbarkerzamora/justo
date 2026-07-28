import { execFileSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(fileURLToPath(new URL("..", import.meta.url)))
const temporaryRoot = mkdtempSync(join(tmpdir(), "justo-packages-"))
const tarballDirectory = join(temporaryRoot, "tarballs")
const consumerDirectory = join(temporaryRoot, "consumer")
const packages = ["core", "tools", "pdf"]

function run(command, args, cwd = root) {
  execFileSync(command, args, { cwd, stdio: "inherit" })
}

function exportTargets(value) {
  if (typeof value === "string") return [value]
  if (!value || typeof value !== "object") return []
  return Object.values(value).flatMap(exportTargets)
}

try {
  mkdirSync(tarballDirectory, { recursive: true })

  for (const packageDirectory of packages) {
    run(
      "pnpm",
      ["pack", "--pack-destination", tarballDirectory],
      join(root, "packages", packageDirectory)
    )
  }

  const tarballs = readdirSync(tarballDirectory)
    .filter((file) => file.endsWith(".tgz"))
    .map((file) => join(tarballDirectory, file))

  if (tarballs.length !== packages.length) {
    throw new Error(
      `Expected ${packages.length} tarballs, found ${tarballs.length}`
    )
  }

  mkdirSync(consumerDirectory, { recursive: true })
  writeFileSync(
    join(consumerDirectory, "package.json"),
    `${JSON.stringify(
      {
        name: "justo-external-consumer",
        private: true,
        type: "module",
        dependencies: Object.fromEntries(
          tarballs.map((tarball) => {
            const manifest = JSON.parse(
              execFileSync("tar", ["-xOf", tarball, "package/package.json"], {
                encoding: "utf8",
              })
            )
            return [manifest.name, `file:${tarball}`]
          })
        ),
      },
      null,
      2
    )}\n`
  )

  run(
    "npm",
    ["install", "--ignore-scripts", "--no-audit", "--no-fund"],
    consumerDirectory
  )

  const installedManifests = new Map()
  for (const packageDirectory of packages) {
    const installedDirectory = join(
      consumerDirectory,
      "node_modules",
      "@stephanbarker",
      `justo-${packageDirectory}`
    )
    const manifest = JSON.parse(
      readFileSync(join(installedDirectory, "package.json"), "utf8")
    )
    installedManifests.set(manifest.name, manifest)
    const dependencyRanges = Object.values(manifest.dependencies ?? {})

    if (dependencyRanges.some((range) => range.startsWith("workspace:"))) {
      throw new Error(
        `${manifest.name} contains an unreplaced workspace dependency`
      )
    }

    for (const target of exportTargets(manifest.exports)) {
      if (!existsSync(join(installedDirectory, target))) {
        throw new Error(`${manifest.name} export target is missing: ${target}`)
      }
    }
  }

  const coreVersion = installedManifests.get("@stephanbarker/justo-core").version
  for (const packageName of ["@stephanbarker/justo-tools", "@stephanbarker/justo-pdf"]) {
    const coreRange =
      installedManifests.get(packageName).dependencies?.["@stephanbarker/justo-core"]
    if (coreRange !== `^${coreVersion}`) {
      throw new Error(
        `${packageName} packed @stephanbarker/justo-core as ${coreRange}, expected ^${coreVersion}`
      )
    }
  }

  writeFileSync(
    join(consumerDirectory, "smoke.mjs"),
    [
      'import "@stephanbarker/justo-core";',
      'import "@stephanbarker/justo-core/settlement";',
      'import "@stephanbarker/justo-tools";',
      'import "@stephanbarker/justo-tools/settlement";',
      'import "@stephanbarker/justo-pdf";',
      'import "@stephanbarker/justo-pdf/settlement";',
      'import "@stephanbarker/justo-pdf/vacations";',
      'console.log("Package runtime imports passed");',
      "",
    ].join("\n")
  )
  writeFileSync(
    join(consumerDirectory, "smoke.ts"),
    [
      'import * as core from "@stephanbarker/justo-core";',
      'import * as settlementCore from "@stephanbarker/justo-core/settlement";',
      'import * as tools from "@stephanbarker/justo-tools";',
      'import * as settlementTools from "@stephanbarker/justo-tools/settlement";',
      'import * as pdf from "@stephanbarker/justo-pdf";',
      'import * as settlementPdf from "@stephanbarker/justo-pdf/settlement";',
      'import * as vacationsPdf from "@stephanbarker/justo-pdf/vacations";',
      "void [core, settlementCore, tools, settlementTools, pdf, settlementPdf, vacationsPdf];",
      "",
    ].join("\n")
  )
  writeFileSync(
    join(consumerDirectory, "tsconfig.json"),
    `${JSON.stringify(
      {
        compilerOptions: {
          module: "NodeNext",
          moduleResolution: "NodeNext",
          noEmit: true,
          skipLibCheck: false,
          strict: true,
        },
        files: ["smoke.ts"],
      },
      null,
      2
    )}\n`
  )

  run(
    process.execPath,
    [
      join(root, "node_modules", "typescript", "bin", "tsc"),
      "-p",
      "tsconfig.json",
    ],
    consumerDirectory
  )
  run(process.execPath, ["smoke.mjs"], consumerDirectory)
  console.log(
    "Package tarballs, exports, declarations, and dependency rewrites passed"
  )
} finally {
  rmSync(temporaryRoot, { recursive: true, force: true })
}
