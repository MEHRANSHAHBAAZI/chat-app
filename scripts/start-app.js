const { exec, spawn } = require('child_process');

function waitForDocker() {
  return new Promise((resolve) => {
    const check = () => {
      exec('docker info', (error) => {
        if (!error) {
          console.log('Docker Engine is ready.');
          resolve();
          return;
        }

        console.log('Waiting for Docker Engine...');
        setTimeout(check, 2000);
      });
    };

    check();
  });
}

async function start() {
  await waitForDocker();

  const compose = spawn(
    'docker',
    ['compose', '-p', 'chat-app', 'up', '-d', '--build'],
    {
      stdio: 'inherit',
      shell: true,
    },
  );

  compose.on('close', (code) => {
    process.exit(code);
  });
}

start();