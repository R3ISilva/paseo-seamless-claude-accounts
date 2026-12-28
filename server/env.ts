import { realpathSync } from "node:fs";
import { join, resolve } from "node:path";

// Follows symlinks, so a link to a forbidden folder is rejected too.
function real(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return resolve(path);
  }
}

/**
 * The plugin's home, from SEAMLESS_CLAUDE_HOME. This variant runs beside the original plugin under
 * the same user, so it refuses to start where the two would share state or logins.
 */
export function jobsHome(env: Record<string, string | undefined>, userHome: string): string {
  const home = env.SEAMLESS_CLAUDE_HOME;
  const config = env.CLAUDE_CONFIG_DIR;
  if (!home) throw new Error("SEAMLESS_CLAUDE_HOME must be set to a folder of its own");
  if (!config) throw new Error("CLAUDE_CONFIG_DIR must be set to a login folder of its own");
  if (real(home) === real(userHome)) {
    throw new Error(`SEAMLESS_CLAUDE_HOME must not be your home folder (${userHome})`);
  }
  if (real(config) === real(join(userHome, ".claude"))) {
    throw new Error("CLAUDE_CONFIG_DIR must not be your default ~/.claude folder");
  }
  return resolve(home);
}
