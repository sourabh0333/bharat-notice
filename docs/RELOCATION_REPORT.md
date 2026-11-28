# Bharat Notice — Relocation Report (Copy and Verify)

| Field | Value |
|---|---|
| Date | 24 November 2026 |
| Prepared by | The AI development assistant (Claude), for founder review |
| Authority | Founder approval of the permanent location `C:\Projects\bharat-notice`; copy-and-verify only |
| Plan followed | `docs/PHASE_0_REPORT.md`, section 12.4 (with the deviation noted in section 4 of this report) |
| Status | **Copy and verification complete. Awaiting founder review.** No cleanup performed; the original folder has not been removed |

---

## 1. Paths

| | Path |
|---|---|
| Source (original, untouched) | `C:\Users\green\Sourabh\My All Projects\Bharat_Noticed` |
| Destination (new) | `C:\Projects\bharat-notice` (created by this task, together with its parent `C:\Projects`) |
| Working files of this task (outside both folders) | Session scratchpad: `bn-source-manifest-before.csv`, `bn-source-manifest-after.csv`, `bn-destination-manifest.csv`, `bn-robocopy.log`. The scratchpad is temporary and may be cleared by the system. The results are recorded in this report |

---

## 2. Source manifest taken before copying

- **Method.** PowerShell `Get-ChildItem -Recurse -File -Force` and `Get-FileHash -Algorithm SHA256`, recording for every file its relative path, size, last-write time (UTC) and SHA-256 hash.
- **Scope.** **Every file in the source folder**, including the trees excluded from the copy, so that the original can later be proven untouched.
- **Size of the run.** 26,216 files hashed, in 868 seconds.

| Top-level item | Files | Copied? |
|---|---|---|
| `.editorconfig`, `.env.example`, `.gitignore`, `.nvmrc`, `docker-compose.yml`, `eslint.config.mjs`, `package.json`, `package-lock.json`, `tsconfig.base.json` | 9 | Yes |
| `apps\` | 12 | Yes |
| `packages\` | 4 | Yes |
| `docs\` | 15 | Yes |
| `checks\` | 23,560 | **No** (excluded) |
| `node_modules\` | 2,605 | **No** (excluded) |
| `graphify-out\` | 11 | **No** (excluded) |
| **Total** | **26,216** | 40 copied |

---

## 3. Copy

**Commands:**
- `New-Item -ItemType Directory C:\Projects`. The destination did not exist beforehand; the script would have stopped if it had.
- `robocopy "<source>" "C:\Projects\bharat-notice" /E /XD node_modules checks graphify-out .git /XF .env /COPY:DAT /DCOPY:T /R:1 /W:1 /NP /LOG:<scratchpad>\bn-robocopy.log`

**Result:**
- robocopy exit code **1**, which means "one or more files copied successfully; no failures". Codes 8 and above would indicate failures.
- From the log:

| | Total | Copied | Skipped | Mismatch | Failed | Extras |
|---|---|---|---|---|---|---|
| Directories | 15 | 12 | 3 | 0 | 0 | 0 |
| Files | 40 | 40 | 0 | 0 | 0 | 0 |
| Bytes | 1.89 MB | 1.89 MB | 0 | 0 | 0 | 0 |

**Files copied (40).** The 9 root files listed above; `apps\admin`, `apps\api` and `apps\mobile` (each `package.json`, `tsconfig.json`, `README.md`, `src\index.ts`); `packages\shared` (the same four files); and all 15 files in `docs\`.

**Excluded, and why:**

| Excluded | In source | Reason |
|---|---|---|
| `node_modules\` | 2,605 files, 38.9 MB | Generated dependencies; reinstalled with `npm ci` (section 7) |
| `checks\` | 23,560 files, 374.7 MB | Throwaway Phase 0 checks, including the accidental nested `checks\expo-reminder\.git`. Its 9 evidence files were copied separately (section 5) |
| `graphify-out\` | 11 files, 2.3 MB | Generated; contains the old absolute path; regenerate if wanted |
| `.git` | None exists | Rule kept so that no Git metadata could be copied |
| `.env` | None exists | Rule kept so that no local secrets could be copied |

The 3 directories robocopy skipped are `node_modules`, `checks` and `graphify-out`. No required source file, document, configuration file or asset was excluded: every file outside those three trees was copied (section 6).

---

## 4. Deviation from the section 12 plan (intentional)

Section 12.2 of the Phase 0 report proposed copying the evidence into the **source's** `docs\evidence\phase0\` before relocation. This task requires the original folder to remain untouched. The evidence was therefore copied **only into the destination**. The source has no `docs\evidence\` folder.

---

## 5. Evidence files: copy and hash verification

All 13 files were copied into `C:\Projects\bharat-notice\docs\evidence\phase0\`. Each copy was hashed and compared with both its source file and the hash recorded in `PHASE_0_REPORT.md` section 12.2.

| # | Destination (`docs\evidence\phase0\…`) | Bytes | Recorded hash (first 16) | Copy hash (first 16) | Result |
|---|---|---|---|---|---|
| 1 | `bengali-tokenisation\phrases.mjs` | 6,647 | `d176f746ebb88c56` | `d176f746ebb88c56` | OK |
| 2 | `bengali-tokenisation\check.mjs` | 7,849 | `be4419b9afb869a5` | `be4419b9afb869a5` | OK |
| 3 | `bengali-tokenisation\results.json` | 101,975 | `43605107c889b465` | `43605107c889b465` | OK |
| 4 | `bengali-tokenisation\package.json` | 254 | `6cef1621a425130e` | `6cef1621a425130e` | OK |
| 5 | `bengali-tokenisation\package-lock.json` | 615 | `4c21d4ae7d7a6022` | `4c21d4ae7d7a6022` | OK |
| 6 | `expo-reminder\App.tsx` | 2,336 | `d3fbc127bdf9ae66` | `d3fbc127bdf9ae66` | OK |
| 7 | `expo-reminder\app.json` | 701 | `78eefc7103b82d07` | `78eefc7103b82d07` | OK |
| 8 | `expo-reminder\package.json` | 490 | `489984141bb8b582` | `489984141bb8b582` | OK |
| 9 | `expo-reminder\package-lock.json` | 229,889 | `759d51a13de9dd7e` | `759d51a13de9dd7e` | OK |
| 10 | `expo-reminder\gradle-build-FAILED-project-path.log` | 67,227 | `a2bcdd84c84f95cd` | `a2bcdd84c84f95cd` | OK |
| 11 | `expo-reminder\gradle-build-SUCCESS-short-path.log` | 32,888 | `26e6e77af9a373c3` | `26e6e77af9a373c3` | OK |
| 12 | `expo-reminder\emulator.log` | 15,655 | `f5cf5ba10861afe1` | `f5cf5ba10861afe1` | OK |
| 13 | `expo-reminder\prebuild.log` | 286 | `fe4abb4f15ca20ae` | `fe4abb4f15ca20ae` | OK |

**Result: 13 of 13 verified.** Total 466,812 bytes, equal to the recorded total.

**Keep the raw evidence local.**
- Files 10–13 (the logs) contain local Windows user names and folder paths. Earlier checks found no credentials or email addresses.
- Nothing has been published. The destination has no Git repository.
- Before Git is initialised, the founder should decide whether to exclude these logs. **Suggestion only; not done:** add `docs/evidence/phase0/**/*.log` to `.gitignore`, or redact the paths.

---

## 6. Source and destination manifest comparison

- **Destination manifest.** Taken after the copy and evidence step, before `npm ci`: **53 files**. That is 40 project files plus 13 evidence files.

| Comparison | Result |
|---|---|
| The 40 in-scope source files vs the 40 destination project files (everything except `docs\evidence\phase0\`), by relative path and SHA-256 | **No differences** |
| `docs\` files included in that comparison | All 15, identical |
| Files in the destination not in the source | Exactly the 13 evidence files (expected; section 5) |
| Source files not in the destination | Exactly the files in `node_modules\` (2,605), `checks\` (23,560) and `graphify-out\` (11): the planned exclusions (section 3). **No unexpected missing file** |
| Changed files | **None** |

**Added after the manifests.** This report, `docs\RELOCATION_REPORT.md`, was written into the destination after the manifests and checks. It is the only file in the destination outside `node_modules` that is not in the 53-file destination manifest.

---

## 7. Git check, dependency installation, lint and type-check (run in the destination)

### 7.1 Git metadata

| Check | Result |
|---|---|
| `C:\Projects\bharat-notice\.git` exists | **No** |
| Any `.git` or `.gitmodules` anywhere in the destination | **None** |
| `.git` in `C:\Projects` or `C:\` | **No** |
| `git -C C:\Projects\bharat-notice rev-parse --is-inside-work-tree` | `fatal: not a git repository (or any of the parent directories): .git` (exit 128) |
| The same check after `npm ci`, lint and type-check | Still "not a git repository"; no `.git` folder |

No Git repository was initialised and no commit was made.

### 7.2 Commands and results

| Command (in `C:\Projects\bharat-notice`) | Exit code | Output summary |
|---|---|---|
| `npm ci` | **0** | "added 101 packages in 4s" |
| `npm run lint` (`eslint .`) | **0** | No findings |
| `npm run typecheck` (`tsc -p tsconfig.json` in each of 4 workspaces) | **0** | `@bharat-notice/admin`, `api`, `mobile`, `shared`: no errors |
| Tool versions | — | TypeScript 6.0.3; ESLint 10.15.0 |

**What this proves:**
- **Proven:** the relocated repository installs and its tooling runs from the new path.
- **Not proven:** any application function. The four workspaces are still Phase 0 placeholders (`export {};`), so **no application was started or tested**.
- **Not re-run:** the native Android build that failed from the old path. Whether the new path fixes it is still to be confirmed (Phase 4, or a separately approved check).

### 7.3 Copied files unchanged by installation

- **Re-hashed:** after `npm ci`, lint and type-check, all 53 destination files outside `node_modules` were hashed again and compared with the destination manifest. **No file changed**, including `package-lock.json`.
- **Installed dependencies:** `node_modules` holds **2,605 files (45 MB)**, the same file count as the source's `node_modules`.

### 7.4 Error in one verification script, and the corrected recount

- **What happened.**
  - The script that confirmed "no copied or evidence file changed after npm ci" stored its comparison result in a variable `$d`.
  - PowerShell variable names are **case-insensitive**, so `$d` overwrote the destination-path variable `$D`.
  - The script's last line, a file count of `"$D\node_modules"`, therefore looked for `C:\node_modules` and failed: "Cannot find path 'C:\node_modules' because it does not exist". It printed a misleading "node_modules files: 0".
- **Effect.**
  - The comparison itself ran **before** the overwrite and is valid.
  - The failed line was a read-only lookup. It created nothing: `C:\node_modules` was checked afterwards and does not exist.
- **Corrected recount** (Bash: `find /c/Projects/bharat-notice/node_modules -type f | wc -l` and `du -sh`): **2,605 files, 45 MB**. The source's `node_modules` also has 2,605 files.
- **Lesson.** Future PowerShell scripts in this project should use distinct variable names, not names differing only in case.

---

## 8. Original folder: initial vs final manifest

**Method.** After the copy, evidence step, `npm ci`, lint and type-check, every file in the original folder was hashed again by the same method as section 2 (relative path, size, last-write time UTC, SHA-256). The result was compared with the initial manifest using `Compare-Object -Property Rel, Length, LastWriteUtc, Hash`.

| Check | Result |
|---|---|
| Files in the initial manifest | 26,216 |
| Files in the final manifest | 26,216 |
| Files added, removed or renamed | **None** |
| Files whose size, last-write time or SHA-256 hash changed | **None** |
| Comparison output | "SOURCE UNCHANGED: identical paths, sizes, modification times and SHA-256 hashes" |
| Folders this task could have created in the original (`docs\evidence`, `.git`, `node_modules\.cache`) | **Absent** |
| Folders outside `checks\` and `node_modules\` modified after the initial manifest was written | **None** |
| Top-level contents of the original | Unchanged: the same 15 items |

**Differences found: none.** The original folder, including `checks\` with its nested `.git`, `node_modules\` and `graphify-out\`, is untouched.

**Limitation.** A file manifest does not record empty directories. That gap was covered for the likely cases by the folder checks above; an exhaustive empty-directory comparison was not made.

---

## 9. Unresolved issues and items for founder review

1. **The original folder remains in place.** Remove it only after the founder has worked in the new folder and approves removal (Phase 0 report, section 12.4, step R9).
2. **Still present and not deleted (founder's later decision):**
   - `checks\` in the original folder, including the accidental nested `checks\expo-reminder\.git`;
   - `C:\Users\soura\bn0x`, including the APK.
3. **Evidence logs contain local user names and paths.** Decide before initialising Git (section 5).
4. **Android build from the new path** not yet verified.
5. **Path references.**
   - `docs/PHASE_0_REPORT.md`, now in both folders, still describes the old path. That is historical text and correct as a record.
   - `graphify-out` was not copied; regenerate in the new folder if wanted.
6. **Claude Code.** To work in the new folder, open a session there. Project memory is keyed to the old path; copy it across if wanted.
7. **Unchanged open items:**
   - MVP-D0 (OPEN);
   - the local database decision;
   - the PostgreSQL localhost restriction and its unverified remote exposure;
   - the Firebase library finding;
   - "All apps start locally" (not met).

---

*Copy and verification only. Nothing in the original folder was modified, moved or deleted. `checks\`, its nested `.git`, and `C:\Users\soura\bn0x` were not deleted. No Docker installation, no PostgreSQL or firewall change, no Windows setting change, no Git initialisation or commit, and no Phase 1 work. No founder decision was taken or approved.*
