import jsonfile from "jsonfile";
import moment from "moment";
import simpleGit from "simple-git";
import random from "random";
import { existsSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const repoDir = dirname(fileURLToPath(import.meta.url));
const dataPath = join(repoDir, "data.json");

// Fall back to the local Git binary if git is not on the global PATH.
const fallbackGit = join(
  process.env.LOCALAPPDATA || "",
  "grok",
  "git",
  "2.55.0.windows.5",
  "cmd",
  "git.exe"
);
const gitBinary = existsSync(fallbackGit) ? fallbackGit : "git";
const git = simpleGit({ baseDir: repoDir, binary: gitBinary });

/**
 * Create a single backdated commit at grid coordinates (x, y)
 * where x is weeks (0..51) and y is day of week (0..6).
 */
export const markCommit = async (x, y) => {
  const date = moment()
    .subtract(1, "y")
    .add(1, "d")
    .add(x, "w")
    .add(y, "d")
    .format();

  await jsonfile.writeFile(dataPath, { date });
  await git.add([dataPath]);
  await git.commit(date, { "--date": date });
  await git.push();
};

/**
 * Generate n random backdated commits across the past year and push.
 */
export const makeCommits = async (n) => {
  for (let i = 0; i < n; i++) {
    // 52 weeks (0..51) + 0..6 days keeps every date within the past year.
    const x = random.int(0, 51);
    const y = random.int(0, 6);
    const date = moment()
      .subtract(1, "y")
      .add(1, "d")
      .add(x, "w")
      .add(y, "d")
      .format();

    await jsonfile.writeFile(dataPath, { date });
    await git.add([dataPath]);
    await git.commit(date, { "--date": date });
    if ((i + 1) % 50 === 0 || i + 1 === n) {
      console.log(`Committed ${i + 1}/${n}: ${date}`);
    }
  }

  console.log("Pushing commits to origin...");
  await git.push();
  console.log("Done!");
};

const commitCount = Number(process.argv[2]) || 400;
await makeCommits(commitCount);
