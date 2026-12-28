import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { describe, it } from "node:test";
import { jobsHome } from "../server/env.ts";
import { cacheFile } from "../server/service.ts";
import { pathsFor, profileDir } from "../server/store.ts";

const env = { SEAMLESS_CLAUDE_HOME: "/srv/jobs", CLAUDE_CONFIG_DIR: "/srv/jobs/login" };

describe("jobsHome", () => {
  it("requires both variables", () => {
    for (const name of ["SEAMLESS_CLAUDE_HOME", "CLAUDE_CONFIG_DIR"]) {
      for (const value of [undefined, ""]) {
        assert.throws(() => jobsHome({ ...env, [name]: value }, "/home/u"), new RegExp(`${name} must be set`));
      }
    }
  });

  it("rejects the user's home and default login", () => {
    assert.throws(() => jobsHome({ ...env, SEAMLESS_CLAUDE_HOME: "/home/u/x/.." }, "/home/u"), /home folder/);
    assert.throws(() => jobsHome({ ...env, CLAUDE_CONFIG_DIR: "/home/u/.claude/" }, "/home/u"), /default/);
  });

  it("rejects a symlink to the user's home", async () => {
    const root = await mkdtemp(join(tmpdir(), "jobs-env-"));
    try {
      await mkdir(join(root, "user"));
      await symlink(join(root, "user"), join(root, "link"));
      assert.throws(
        () => jobsHome({ ...env, SEAMLESS_CLAUDE_HOME: join(root, "link") }, join(root, "user")),
        /home folder/,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("keeps profiles, state and cache inside SEAMLESS_CLAUDE_HOME", () => {
    const home = jobsHome(env, "/home/u");
    const paths = pathsFor(home, env);
    for (const path of [
      paths.home,
      paths.live,
      paths.liveSettings,
      paths.data,
      profileDir(paths, "me"),
      cacheFile(home),
    ]) {
      assert.ok(path === home || path.startsWith(home + sep), path);
    }
  });
});
