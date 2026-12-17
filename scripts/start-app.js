const { execFile, spawn } = require('child_process');

const DOCKER_TIMEOUT_SECONDS = 60;

function run(command, args) {
  return new Promise((resolve) => {
    execFile(command, args, (error, stdout, stderr) => {
      resolve({
        success: !error,
        stdout: stdout.trim(),
        stderr: stderr.trim(),
      });
    });
  });
}

async function waitForDocker() {
  const dockerInstalled = await run('docker', ['--version']);

  if (!dockerInstalled.success) {
    console.error(
      '\nDocker is not installed or is not available in your PATH.',
    );
    console.error(
      'Install Docker Desktop, open it, wait until it says "Engine running", then try again.\n',
    );
    process.exit(1);
  }

  const deadline = Date.now() + DOCKER_TIMEOUT_SECONDS * 1000;

  while (Date.now() < deadline) {
    const engine = await run('docker', ['info']);

    if (engine.success) {
      console.log('Docker Engine is running and ready.');
      return;
    }

    console.log(
      'Docker Engine is not ready. Start Docker Desktop and wait for it to finish loading...',
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  console.error(
    `\nDocker Engine did not start within ${DOCKER_TIMEOUT_SECONDS} seconds.`,
  );
  console.error(
    'Open Docker Desktop, start its Engine, wait for "Engine running", then run this command again.\n',
  );
  process.exit(1);
}

async function start() {
  await waitForDocker();

  const compose = spawn(
    'docker',
    ['compose', '-p', 'chat-app', 'up', '-d', '--build'],
    {
      stdio: 'inherit',
    },
  );

  compose.on('close', (code) => {
    if (code === 0) {
      console.log('\nChatApp has started.');
      console.log('Open http://localhost:5173 in your browser.');
      console.log('New accounts start at http://localhost:5173/register');
    }

    process.exit(code);
  });
}

start();