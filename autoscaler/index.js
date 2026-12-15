const fs = require('fs');
const path = require('path');
const Docker = require('dockerode');
const { execFile } = require('child_process');

const socketPath = fs.existsSync('/var/run/docker.sock')
  ? '/var/run/docker.sock'
  : '//./pipe/docker_engine';

const docker = new Docker({
  socketPath,
});

async function getChatServiceContainers() {
  return docker.listContainers({
    filters: {
      label: ['com.docker.compose.service=chat-service'],
    },
  });
}

async function getCpuUsage(container) {
  const dockerContainer = docker.getContainer(container.Id);

  const stats = await dockerContainer.stats({
    stream: false,
  });

  const cpuDelta =
    stats.cpu_stats.cpu_usage.total_usage -
    stats.precpu_stats.cpu_usage.total_usage;

  const systemDelta =
    stats.cpu_stats.system_cpu_usage -
    stats.precpu_stats.system_cpu_usage;

  const onlineCpus =
    stats.cpu_stats.online_cpus ||
    stats.cpu_stats.cpu_usage.percpu_usage?.length ||
    1;

  const cpuPercent =
    systemDelta > 0
      ? (cpuDelta / systemDelta) * onlineCpus * 100
      : 0;

  return cpuPercent;
}

function getScalingDecision(cpuUsages){
    const averageCpu =
        cpuUsages.reduce((sum, cpu) => sum + cpu, 0) / cpuUsages.length;
    if (averageCpu > 70) {
        return {
            averageCpu,
            action: 'scale-up',
        };
    }

    if (averageCpu < 30) {
        return{
            averageCpu,
            action: 'scale-down',
        };
    }
    return {
        averageCpu,
        action: 'no-change',
    };
}

async function scaleChatService(targetCount) {
  const composeFilePath = [
    path.resolve(__dirname, '..', 'docker-compose.yml'),
    '/workspace/docker-compose.yml',
  ].find((candidate) => fs.existsSync(candidate));

  if (!composeFilePath) {
    throw new Error('Could not find docker-compose.yml for scaling chat-service.');
  }

  return new Promise((resolve, reject) => {
    execFile(
      'docker',
      [
        'compose',
        '-f',
        composeFilePath,
        '-p',
        'chat-app',
        'up',
        '-d',
        '--no-recreate',
        '--scale',
        `chat-service=${targetCount}`,
        'chat-service',
      ],
      {
        cwd: path.dirname(composeFilePath),
      },
      (error, stdout, stderr) => {
        if (error) {
          console.error(stderr || error.message);
          reject(error);
          return;
        }

        console.log(stdout);
        if (stderr) {
          console.error(stderr);
        }
        resolve();
      },
    );
  });
}

async function main() {
  const containers = await getChatServiceContainers();

  console.log(`Chat service instances: ${containers.length}`);

  const cpuUsages = [];

  for (const container of containers) {
    const cpu = await getCpuUsage(container);

    cpuUsages.push(cpu);

    console.log(
      `${container.Names[0]} → CPU: ${cpu.toFixed(2)}%`,
    );
  }

  const decision = getScalingDecision(cpuUsages);

  console.log(
    `Average CPU: ${decision.averageCpu.toFixed(2)}%`,
  );

  console.log(`Decision: ${decision.action}`);

  if (decision.action === 'scale-up') {
    await scaleChatService(containers.length + 1);
  }

  if (decision.action === 'scale-down' && containers.length > 1) {
    await scaleChatService(containers.length - 1);
  }
}

async function loop() {
  try {
    await main();
  } catch (error) {
    console.error('Autoscaler error:', error);
  }

  setTimeout(loop, 10000);
}

loop();